import { useState, useEffect } from 'react';
import { Search, Plus, Store, Package, IndianRupee, AlertCircle, Trash2, Edit2, RefreshCw } from 'lucide-react';
import './index.css';

// ============================================================================
// ⚠️ IMPORTANT: REPLACE THIS URL WITH YOUR DEPLOYED GOOGLE APPS SCRIPT WEB APP URL
// const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyku1Wrfwm_d9aaNdyOArR-Q1X6waC4b02FiWxjcVwijy0gDhZ-gfbwNbxxHRkNJoZ4/exec"; 
// Deployment ID : AKfycbxHTLp2ikAvsQWo40Ng57-ohxFct55udvTk1AfAEn-aGM2ypLWJvY4i3UQCTPypuSss
// ============================================================================
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyku1Wrfwm_d9aaNdyOArR-Q1X6waC4b02FiWxjcVwijy0gDhZ-gfbwNbxxHRkNJoZ4/exec"; 

function App() {
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [editId, setEditId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    productName: '',
    category: 'કરિયાણું (Grocery)',
    purchasePrice: '',
    sellingPrice: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Categories list
  const categories = [
    'કરિયાણું (Grocery)',
    'શાકભાજી (Vegetables)',
    'ફળો (Fruits)',
    'ડેરી અને બેકરી (Dairy & Bakery)',
    'નાસ્તો (Snacks)',
    'પીણાં (Beverages)',
    'અન્ય (Other)'
  ];

  // Fetch products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      
      if (SCRIPT_URL.includes("docs.google.com/spreadsheets")) {
        setProducts([]);
        showToast("Error: Please put the Google Apps Script Web App URL, not the Google Sheet link!", "error");
        setLoading(false);
        return;
      }

      if (!SCRIPT_URL || !SCRIPT_URL.startsWith("http")) {
        setProducts([]);
        showToast("Error: API URL Not Set", "error");
        setLoading(false);
        return;
      }

      const response = await fetch(SCRIPT_URL);
      const result = await response.json();
      
      if (result.status === 'success') {
        // Reverse array to show newest first
        setProducts(result.data.reverse());
      } else {
        showToast("માહિતી લાવવામાં ભૂલ (Fetch Error)", "error");
      }
    } catch (error) {
      console.error('Fetch error:', error);
      showToast("નેટવર્ક એરર (Network Error)", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.productName || !formData.purchasePrice || !formData.sellingPrice) {
      showToast("કૃપા કરીને બધી માહિતી ભરો (Fill all fields)", "error");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        ...formData,
        action: editId ? 'edit' : 'add',
        id: editId
      };
      
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        // Instead of typical JSON, AppsScript handles text/plain without CORS preflight issues more reliably
        body: JSON.stringify(payload),
      });
      
      const result = await response.json();
      
      if (result.status === 'success') {
        showToast(editId ? "પ્રોડક્ટ સુધારવામાં આવી (Product Updated)" : "પ્રોડક્ટ ઉમેરવામાં આવી (Product Added)");
        setIsModalOpen(false);
        setEditId(null);
        setFormData({
          productName: '',
          category: formData.category, // Keep same category selected
          purchasePrice: '',
          sellingPrice: ''
        });
        fetchProducts(); // Refresh list
      } else {
        showToast("ભૂલ આવી (Error occurred)", "error");
      }
    } catch (error) {
      console.error('Submit error:', error);
      showToast("નેટવર્ક એરર (Network Error)", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (product) => {
    setFormData({
      productName: product['ઉત્પાદન નામ (Product Name)'] || product['Product Name'] || '',
      category: product['કેટેગરી (Category)'] || product['Category'] || 'કરિયાણું (Grocery)',
      purchasePrice: product['ખરીદ કિંમત (Purchase Price)'] || product['Purchase Price'] || '',
      sellingPrice: product['વેચાણ કિંમત (Selling Price)'] || product['Selling Price'] || ''
    });
    setEditId(product.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (product) => {
    if (window.confirm(`શું તમે ખરેખર "${product['ઉત્પાદન નામ (Product Name)'] || product['Product Name']}" ને કાઢી નાખવા માંગો છો? (Are you sure?)`)) {
      try {
        setLoading(true);
        const response = await fetch(SCRIPT_URL, {
          method: 'POST',
          body: JSON.stringify({ action: 'delete', id: product.id }),
        });
        const result = await response.json();
        
        if (result.status === 'success') {
          showToast("પ્રોડક્ટ ડીલીટ થઈ ગઈ (Deleted)");
          fetchProducts();
        } else {
          showToast("ભૂલ આવી (Error)", "error");
          setLoading(false);
        }
      } catch (error) {
        console.error('Delete error:', error);
        showToast("નેટવર્ક એરર (Network Error)", "error");
        setLoading(false);
      }
    }
  };

  // Filter products based on search
  const filteredProducts = products.filter(p => {
    const name = p['ઉત્પાદન નામ (Product Name)'] || p['Product Name'] || '';
    const cat = p['કેટેગરી (Category)'] || p['Category'] || '';
    const query = searchQuery.toLowerCase();
    return name.toLowerCase().includes(query) || cat.toLowerCase().includes(query);
  });

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Store size={25} />
          <h1>ઉમિયાજી ગ્રોસરી શોપ</h1>
        </div>
        <p>સ્ટોક અને ભાવ મેનેજમેન્ટ</p>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {/* Search Bar & Refresh */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <div className="search-container" style={{ flex: 1, margin: 0 }}>
            <Search className="search-icon" size={20} />
            <input 
              type="text" 
              className="search-input" 
              placeholder="પ્રોડક્ટ શોધો... (Search product)" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button 
            onClick={() => {
              setSearchQuery('');
              fetchProducts();
            }}
            disabled={loading}
            style={{ 
              backgroundColor: 'white', 
              border: '1px solid var(--border)', 
              borderRadius: 'var(--radius-lg)', 
              padding: '0 16px', 
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-sm)',
              color: 'var(--primary)',
              transition: 'all 0.2s'
            }}
            aria-label="Refresh Data"
          >
            <RefreshCw size={22} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          </button>
        </div>

        {/* Product List or Loading */}
        {loading ? (
          <div className="loader-container">
            <div className="spinner"></div>
            <p>માહિતી લાવી રહ્યા છીએ...</p>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="product-list">
            {filteredProducts.map((product, index) => (
              <div key={product.id || index} className="product-card">
                <div className="product-header">
                  <div>
                    <h3 className="product-name">{product['ઉત્પાદન નામ (Product Name)'] || product['Product Name']}</h3>
                    <span className="product-category">{product['કેટેગરી (Category)'] || product['Category']}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => handleEdit(product)}
                      style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', padding: '4px' }}
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(product)}
                      style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                
                <div className="price-container">
                  <div className="price-item">
                    <span className="price-label">ખરીદ કિંમત (Buy)</span>
                    <div style={{ display: 'flex', alignItems: 'center', color: '#ef4444', gap: '2px' }}>
                      <IndianRupee size={14} />
                      <span className="price-value">{product['ખરીદ કિંમત (Purchase Price)'] || product['Purchase Price'] || '0'}</span>
                    </div>
                  </div>
                  
                  <div className="price-item" style={{ alignItems: 'flex-end' }}>
                    <span className="price-label">વેચાણ કિંમત (Sell)</span>
                    <div style={{ display: 'flex', alignItems: 'center', color: '#059669', gap: '2px' }}>
                      <IndianRupee size={16} />
                      <span className="price-value" style={{ fontSize: '18px' }}>{product['વેચાણ કિંમત (Selling Price)'] || product['Selling Price'] || '0'}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            {searchQuery ? (
              <>
                <Search size={48} className="empty-icon" />
                <h3>કોઈ પ્રોડક્ટ મળી નથી</h3>
                <p>તમારા સર્ચ માટે કોઈ માહિતી ઉપલબ્ધ નથી.</p>
              </>
            ) : (
              <>
                <Package size={48} className="empty-icon" />
                <h3>લિસ્ટ ખાલી છે</h3>
                <p>હજી સુધી કોઈ પ્રોડક્ટ ઉમેરવામાં આવી નથી. નીચેના બટન પર ક્લિક કરીને નવી પ્રોડક્ટ ઉમેરો.</p>
              </>
            )}
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      <button 
        className="fab" 
        onClick={() => {
          setEditId(null);
          setFormData({
            productName: '',
            category: 'કરિયાણું (Grocery)',
            purchasePrice: '',
            sellingPrice: ''
          });
          setIsModalOpen(true);
        }}
        aria-label="Add Product"
      >
        <Plus size={28} />
      </button>

      {/* Add Product Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => !isSubmitting && setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editId ? "પ્રોડક્ટ સુધારો (Edit)" : "નવી પ્રોડક્ટ ઉમેરો"}</h2>
              <button className="close-button" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>
                <Plus size={24} style={{ transform: 'rotate(45deg)' }} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">પ્રોડક્ટનું નામ (Product Name) *</label>
                <input 
                  type="text" 
                  name="productName"
                  className="form-input" 
                  placeholder="દા.ત. આશીર્વાદ લોટ 5kg" 
                  value={formData.productName}
                  onChange={handleInputChange}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="form-group">
                <label className="form-label">કેટેગરી (Category) *</label>
                <select 
                  name="category"
                  className="form-select" 
                  value={formData.category}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">ખરીદ કિંમત (Buy) *</label>
                  <div style={{ position: 'relative' }}>
                    <IndianRupee size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                    <input 
                      type="number" 
                      name="purchasePrice"
                      className="form-input" 
                      style={{ paddingLeft: '32px' }}
                      placeholder="0" 
                      value={formData.purchasePrice}
                      onChange={handleInputChange}
                      required
                      min="0"
                      step="any"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">વેચાણ કિંમત (Sell) *</label>
                  <div style={{ position: 'relative' }}>
                    <IndianRupee size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                    <input 
                      type="number" 
                      name="sellingPrice"
                      className="form-input" 
                      style={{ paddingLeft: '32px' }}
                      placeholder="0" 
                      value={formData.sellingPrice}
                      onChange={handleInputChange}
                      required
                      min="0"
                      step="any"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

              <button type="submit" className="submit-btn" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                    સાચવી રહ્યા છીએ...
                  </>
                ) : (
                  'માહિતી સાચવો (Save)'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
