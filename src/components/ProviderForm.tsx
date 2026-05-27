import { useState, useEffect } from 'react';
import { useProviderStore } from '../stores/providerStore';
import { llmApi, keychainApi } from '../lib/invoke';
import type { Provider } from '../types';

interface ProviderFormProps {
  provider?: Provider | null;
  onClose: () => void;
}

export default function ProviderForm({ provider, onClose }: ProviderFormProps) {
  const { createProvider, updateProvider } = useProviderStore();
  const [name, setName] = useState(provider?.name ?? '');
  const [format, setFormat] = useState<string>(provider?.format ?? 'openai');
  const [endpoint, setEndpoint] = useState(provider?.endpoint ?? '');
  const [modelName, setModelName] = useState(provider?.model_name ?? '');
  const [apiKey, setApiKey] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (provider) {
      keychainApi.getApiKey(provider.id).then(setApiKey).catch(() => setApiKey(''));
    }
  }, [provider]);

  const isEdit = !!provider;

  const handleSave = async () => {
    if (!name.trim() || !endpoint.trim() || !modelName.trim()) return;
    let savedProviderId: string;
    if (isEdit) {
      savedProviderId = provider!.id;
      await updateProvider(provider!.id, name.trim(), format, endpoint.trim(), modelName.trim());
    } else {
      await createProvider(name.trim(), format, endpoint.trim(), modelName.trim());
      const providers = useProviderStore.getState().providers;
      const newProvider = providers.find(
        (p) => p.name === name.trim() && p.endpoint === endpoint.trim() && p.model_name === modelName.trim()
      );
      savedProviderId = newProvider?.id ?? '';
    }
    if (savedProviderId && apiKey.trim()) {
      await keychainApi.saveApiKey(savedProviderId, apiKey.trim());
    } else if (savedProviderId && !apiKey.trim()) {
      await keychainApi.deleteApiKey(savedProviderId);
    }
    onClose();
  };

  const handleTest = async () => {
    if (!provider) return;
    setTesting(true);
    setTestResult(null);
    try {
      if (apiKey.trim()) {
        await keychainApi.saveApiKey(provider.id, apiKey.trim());
      }
      const result = await llmApi.testConnection(provider.id);
      setTestResult(result);
    } catch (err) {
      setTestResult(`连接失败: ${String(err)}`);
    }
    setTesting(false);
  };

  return (
    <div className="card">
      <h3 className="section-title mb-lg">{isEdit ? '编辑模型' : '新增模型'}</h3>

      <div className="mb-md">
        <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>名称</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="例如: GPT-4o" />
      </div>

      <div className="mb-md">
        <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>格式</label>
        <select className="select" value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic</option>
        </select>
      </div>

      <div className="mb-md">
        <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>端点</label>
        <input className="input" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="https://api.openai.com/v1" />
      </div>

      <div className="mb-md">
        <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>模型名称</label>
        <input className="input" value={modelName} onChange={(e) => setModelName(e.target.value)} placeholder="例如: gpt-4o" />
      </div>

      <div className="mb-lg">
        <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>
          API Key（存储在 macOS Keychain）
        </label>
        <input
          type="password"
          className="input"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="例如: sk-..."
        />
      </div>

      <div className="flex gap-sm">
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={!name.trim() || !endpoint.trim() || !modelName.trim()}
        >
          保存
        </button>
        <button className="btn btn-secondary" onClick={onClose}>取消</button>
        {isEdit && (
          <button className="btn btn-secondary" onClick={handleTest} disabled={testing}>
            {testing ? '测试中...' : '测试连接'}
          </button>
        )}
      </div>

      {testResult && (
        <div className={`mt-md ${testResult.startsWith('连接失败') ? 'insight' : ''}`}
          style={testResult.startsWith('连接失败') ? {} : {
            background: 'var(--bg-success)',
            color: 'var(--success)',
            borderLeft: '3px solid var(--success)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-md) 14px',
            fontSize: 'var(--font-size-sm)',
          }}>
          {testResult}
        </div>
      )}
    </div>
  );
}
