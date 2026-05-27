import ProductList from '../components/ProductList';
import ProductDetail from '../components/ProductDetail';

export default function ProductPage() {
  return (
    <div style={{ display: 'flex', height: '100%' }}>
      <div style={{ width: 260, padding: 'var(--space-lg)', borderRight: '1px solid var(--border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <ProductList />
      </div>
      <div style={{ flex: 1, padding: 'var(--space-lg)', overflow: 'auto' }}>
        <ProductDetail />
      </div>
    </div>
  );
}
