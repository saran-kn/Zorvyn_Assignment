import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, PieChart, Pie, Cell 
} from 'recharts';
import { 
  Wallet, TrendingUp, TrendingDown, Sun, Moon, Plus, Target, Lightbulb, Trash2, Edit3 
} from 'lucide-react';
import { initialTransactions, spendCategories, incomesCategories } from './mockData';

export default function App() {
  const [theme, setTheme] = useState('light');
  const [role, setRole] = useState('viewer'); // 'viewer' | 'admin'
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('finance-dashboard-txs');
    return saved ? JSON.parse(saved) : initialTransactions;
  });
  
  const [searchEntry, setSearchEntry] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  // Theme toggle
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Persist transactions
  useEffect(() => {
    localStorage.setItem('finance-dashboard-txs', JSON.stringify(transactions));
  }, [transactions]);

  // Derived Values
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    transactions.forEach(tx => {
      if (tx.type === 'income') income += Number(tx.amount);
      if (tx.type === 'expense') expense += Number(tx.amount);
    });
    return { income, expense, balance: income - expense };
  }, [transactions]);

  // Charts Data Prep
  // 1. Expense Breakdown (Pie Chart)
  const categoryData = useMemo(() => {
    const expenses = transactions.filter(t => t.type === 'expense');
    const grouped = expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
      return acc;
    }, {});
    return Object.keys(grouped).map(key => ({ name: key, value: grouped[key] })).sort((a,b) => b.value - a.value);
  }, [transactions]);
  
  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

  // 2. Trend Data (Income vs Expense over dates - mocked simply with an area chart)
  const trendData = useMemo(() => {
    const groups = transactions.reduce((acc, t) => {
      if(!acc[t.date]) acc[t.date] = { date: t.date, income: 0, expense: 0 };
      acc[t.date][t.type] += Number(t.amount);
      return acc;
    }, {});
    return Object.values(groups).sort((a,b) => new Date(a.date) - new Date(b.date));
  }, [transactions]);

  // Insights Data
  const highestExpense = categoryData.length ? categoryData[0] : null;

  // Transactions Display
  const filteredTransactions = useMemo(() => {
    let res = transactions;
    if (searchEntry) {
      res = res.filter(t => t.name.toLowerCase().includes(searchEntry.toLowerCase()) ||
                            t.category.toLowerCase().includes(searchEntry.toLowerCase()));
    }
    if (filterCategory) {
      res = res.filter(t => t.category === filterCategory);
    }
    return res.sort((a,b) => new Date(b.date) - new Date(a.date));
  }, [transactions, searchEntry, filterCategory]);

  const handleDelete = (id) => {
    if(window.confirm('Are you sure you want to delete this transaction?')) {
      setTransactions(transactions.filter(t => t.id !== id));
    }
  }

  const openForm = (tx = null) => {
    setEditingTx(tx);
    setIsModalOpen(true);
  }

  const handleSave = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      id: editingTx ? editingTx.id : Date.now().toString(),
      name: formData.get('name'),
      amount: Number(formData.get('amount')),
      category: formData.get('category'),
      date: formData.get('date'),
      type: formData.get('type')
    };

    if (editingTx) {
      setTransactions(transactions.map(t => t.id === data.id ? data : t));
    } else {
      setTransactions([data, ...transactions]);
    }
    setIsModalOpen(false);
  }

  return (
    <div className="dashboard-container">
      <div className="main-content">
        
        {/* Header */}
        <header className="header">
          <div className="header-title">
            <h1>Finance Dashboard</h1>
            <p>Welcome back! Here's your financial overview.</p>
          </div>
          <div className="header-actions">
            <select 
              className="role-select" 
              value={role} 
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="viewer">Viewer Mode</option>
              <option value="admin">Admin Mode</option>
            </select>
            <button 
              className="btn btn-icon"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              title="Toggle Theme"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            {role === 'admin' && (
              <button className="btn btn-primary" onClick={() => openForm(null)}>
                <Plus size={20} />
                Add Transaction
              </button>
            )}
          </div>
        </header>

        {/* Summary Cards */}
        <div className="summary-grid">
          <div className="summary-card">
            <div className="icon-wrapper balance">
              <Wallet size={28} />
            </div>
            <div className="card-details">
              <h3>Total Balance</h3>
              <p className="amount">${summary.balance.toLocaleString('en-US', {minimumFractionDigits: 2})}</p>
            </div>
          </div>
          <div className="summary-card">
            <div className="icon-wrapper income">
              <TrendingUp size={28} />
            </div>
            <div className="card-details">
              <h3>Total Income</h3>
              <p className="amount">${summary.income.toLocaleString('en-US', {minimumFractionDigits: 2})}</p>
            </div>
          </div>
          <div className="summary-card">
            <div className="icon-wrapper expense">
              <TrendingDown size={28} />
            </div>
            <div className="card-details">
              <h3>Total Expense</h3>
              <p className="amount">${summary.expense.toLocaleString('en-US', {minimumFractionDigits: 2})}</p>
            </div>
          </div>
        </div>

        {/* Main Grid for Charts & Lists */}
        <div className="dashboard-grid">
          <div className="grid-left-col" style={{display: 'flex', flexDirection: 'column', gap: '1.5rem'}}>
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Income vs Expenses</h2>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)"/>
                    <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{fontSize: 12}} />
                    <YAxis stroke="var(--text-secondary)" tick={{fontSize: 12}} />
                    <Tooltip 
                      contentStyle={{backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', borderRadius: '8px'}}
                    />
                    <Area type="monotone" dataKey="income" stroke="#10b981" fillOpacity={1} fill="url(#colorIncome)" />
                    <Area type="monotone" dataKey="expense" stroke="#ef4444" fillOpacity={1} fill="url(#colorExpense)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Recent Transactions</h2>
              </div>
              
              <div className="transaction-filters">
                <input 
                  type="text" 
                  placeholder="Search transactions..." 
                  className="filter-input"
                  value={searchEntry}
                  onChange={(e) => setSearchEntry(e.target.value)}
                />
                <select 
                  className="filter-input" 
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {[...new Set(transactions.map(t => t.category))].map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="transaction-list">
                {filteredTransactions.length === 0 ? (
                  <p style={{color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem'}}>No transactions found.</p>
                ) : (
                  filteredTransactions.map(tx => (
                    <div key={tx.id} className="transaction-item">
                      <div className="tx-left">
                        <div className={`tx-icon ${tx.type}`}>
                          {tx.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="tx-details">
                          <h4>{tx.name}</h4>
                          <p>{tx.category} • {tx.date}</p>
                        </div>
                      </div>
                      <div className="tx-right">
                        <span className={`tx-amount ${tx.type}`}>
                          {tx.type === 'income' ? '+' : '-'}${Number(tx.amount).toFixed(2)}
                        </span>
                        {role === 'admin' && (
                          <div className="tx-actions">
                            <button onClick={() => openForm(tx)} title="Edit"><Edit3 size={16} /></button>
                            <button onClick={() => handleDelete(tx.id)} title="Delete"><Trash2 size={16} /></button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="grid-right-col" style={{display: 'flex', flexDirection: 'column', gap: '1.5rem'}}>
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Expenses by Category</h2>
              </div>
              <div className="chart-container" style={{minHeight: '260px'}}>
                {categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', borderRadius: '8px'}}
                        itemStyle={{color: 'var(--text-primary)'}}
                        formatter={(value) => `$${value}`}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{display:'flex', alignItems:'center', justifyContent:'center', height:'100%', color:'var(--text-secondary)'}}>
                    No expense data available.
                  </div>
                )}
              </div>
              {/* Category Legend */}
              <div style={{display:'flex', flexWrap:'wrap', gap:'0.8rem', justifyContent:'center'}}>
                {categoryData.map((entry, index) => (
                  <div key={entry.name} style={{display:'flex', alignItems:'center', gap:'0.3rem', fontSize:'0.8rem', color:'var(--text-secondary)'}}>
                    <span style={{width:'8px', height:'8px', borderRadius:'50%', background:COLORS[index % COLORS.length]}}></span>
                    {entry.name}
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Smart Insights</h2>
              </div>
              <div className="insights-list">
                <div className="insight-card">
                  <Target size={20} className="insight-icon" />
                  <div className="insight-content">
                    <h4>Highest Spending</h4>
                    <p>
                      {highestExpense ? 
                        `Your biggest expense category is ${highestExpense.name} at $${highestExpense.value}. Consider reviewing these expenses to save more.` :
                        `Not enough data to analyze spending.`
                      }
                    </p>
                  </div>
                </div>
                <div className="insight-card">
                  <Lightbulb size={20} className="insight-icon" />
                  <div className="insight-content">
                    <h4>Overview</h4>
                    <p>
                      {summary.balance >= 0 ? 
                        `Good job! You have a positive balance. You have saved $${summary.balance.toLocaleString('en-US', {minimumFractionDigits: 2})} this period.` :
                        `Watch out! Your expenses exceed your income by $${Math.abs(summary.balance).toLocaleString('en-US', {minimumFractionDigits: 2})}.`
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Add/Edit Modal */}
        {isModalOpen && (
          <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editingTx ? 'Edit Transaction' : 'New Transaction'}</h2>
                <button className="modal-close" onClick={() => setIsModalOpen(false)}>×</button>
              </div>
              <form onSubmit={handleSave}>
                <div className="form-group">
                  <label>Title</label>
                  <input type="text" name="name" className="form-control" required defaultValue={editingTx?.name} placeholder="e.g. Grocery Store" />
                </div>
                <div className="form-group">
                  <label>Amount ($)</label>
                  <input type="number" step="0.01" name="amount" className="form-control" required defaultValue={editingTx?.amount} />
                </div>
                <div style={{display: 'flex', gap: '1rem', width: '100%'}}>
                  <div className="form-group" style={{flex: 1}}>
                    <label>Type</label>
                    <select name="type" className="form-control" required defaultValue={editingTx?.type || 'expense'}>
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </div>
                  <div className="form-group" style={{flex: 1}}>
                    <label>Date</label>
                    <input type="date" name="date" className="form-control" required defaultValue={editingTx?.date || new Date().toISOString().split('T')[0]} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <input type="text" name="category" className="form-control" required defaultValue={editingTx?.category} placeholder="e.g. Dining" list="category-options" />
                  <datalist id="category-options">
                    {spendCategories.concat(incomesCategories).map(c => <option key={c} value={c} />)}
                  </datalist>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editingTx ? 'Save Changes' : 'Add Transaction'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
