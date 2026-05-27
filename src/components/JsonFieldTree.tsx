import { useState, useEffect } from 'react';
import { useTaskStore } from '../stores/taskStore';
import { fsApi } from '../lib/invoke';

export interface FieldNode {
  key: string;
  path: string;
  isString: boolean;
  checked: boolean;
  children?: FieldNode[];
  isArrayAggregate?: boolean;
}

interface JsonFieldTreeProps {
  onSelectionChange?: (checkedPaths: string[]) => void;
}

function collectCheckedPaths(nodes: FieldNode[]): string[] {
  const paths: string[] = [];
  const walk = (list: FieldNode[]) => {
    for (const node of list) {
      if (node.isString && node.checked) {
        paths.push(node.path);
      }
      if (node.children) walk(node.children);
    }
  };
  walk(nodes);
  return paths;
}

function buildTree(obj: unknown, parentPath = ''): FieldNode[] {
  if (obj === null || obj === undefined) return [];
  if (typeof obj !== 'object') return [];

  if (Array.isArray(obj)) {
    const allObjects = obj.every((item) => typeof item === 'object' && item !== null && !Array.isArray(item));

    if (allObjects && obj.length > 0) {
      const firstKeys = Object.keys(obj[0] as Record<string, unknown>);
      return firstKeys.map((key) => {
        const firstVal = (obj[0] as Record<string, unknown>)[key];
        const aggPath = parentPath ? `${parentPath}.items[*].${key}` : `items[*].${key}`;
        const children = typeof firstVal === 'object' && firstVal !== null
          ? buildTree(firstVal, aggPath)
          : undefined;

        return {
          key: `items[*].${key}`,
          path: aggPath,
          isString: typeof firstVal === 'string',
          checked: typeof firstVal === 'string',
          children,
          isArrayAggregate: true,
        };
      });
    }

    return obj.flatMap((item, idx) => {
      const itemPath = parentPath ? `${parentPath}.${idx}` : String(idx);
      return buildTree(item, itemPath);
    });
  }

  return Object.entries(obj as Record<string, unknown>).map(([key, val]) => {
    const nodePath = parentPath ? `${parentPath}.${key}` : key;
    const isString = typeof val === 'string';
    const children = typeof val === 'object' && val !== null ? buildTree(val, nodePath) : undefined;

    return {
      key,
      path: nodePath,
      isString,
      checked: isString,
      children,
    };
  });
}

export { collectCheckedPaths };

export default function JsonFieldTree({ onSelectionChange }: JsonFieldTreeProps) {
  const { currentTask } = useTaskStore();
  const [fields, setFields] = useState<FieldNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentTask) return;
    setLoading(true);
    setError(null);

    const loadJson = async () => {
      try {
        const content = await fsApi.readFileContent(currentTask.source_file_path);
        const parsed = JSON.parse(content);
        const tree = buildTree(parsed);
        setFields(tree);
        onSelectionChange?.(collectCheckedPaths(tree));
      } catch (err) {
        setError(String(err));
      }
      setLoading(false);
    };

    loadJson();
  }, [currentTask]);

  const toggleField = (path: string) => {
    const update = (nodes: FieldNode[]): FieldNode[] => {
      const updated = nodes.map((node) => {
        if (node.path === path && node.isString) {
          return { ...node, checked: !node.checked };
        }
        if (node.children) {
          return { ...node, children: update(node.children) };
        }
        return node;
      });
      onSelectionChange?.(collectCheckedPaths(updated));
      return updated;
    };
    setFields(update(fields));
  };

  const renderNode = (node: FieldNode, depth: number) => (
    <div key={node.path}>
      <div
        className="flex items-center gap-sm"
        style={{ padding: '3px 0', paddingLeft: depth * 16 }}
      >
        {node.isString ? (
          <label className="flex items-center gap-sm" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={node.checked}
              onChange={() => toggleField(node.path)}
              style={{ accentColor: 'var(--accent)' }}
            />
            <span className="text-sm text-primary font-mono">{node.key}</span>
            {node.isArrayAggregate && (
              <span className="badge badge-accent" style={{ fontSize: 9 }}>[*]</span>
            )}
          </label>
        ) : (
          <span className="text-sm text-secondary font-medium">
            {node.isArrayAggregate ? (
              <>{node.key} <span className="badge badge-accent" style={{ fontSize: 9 }}>[*]</span></>
            ) : (
              <>{node.key}</>
            )}
          </span>
        )}
      </div>
      {node.children?.map((child) => renderNode(child, depth + 1))}
    </div>
  );

  if (loading) return <div className="text-sm text-tertiary">加载中...</div>;
  if (error) return <div className="text-sm text-danger">加载失败: {error}</div>;

  return (
    <div className="text-sm">
      <div className="text-xs text-tertiary mb-sm">
        勾选需要翻译的字段（默认仅字符串值）
      </div>
      {fields.map((node) => renderNode(node, 0))}
    </div>
  );
}
