import React, { useState, useCallback } from 'react'
import './App.css'
import SiglumTable from './components/SiglumTable'
import SiglumModal from './components/SiglumModal'
import { Button } from 'antd'
import { Plus } from 'lucide-react'

const INITIAL_DATA = [
  {
    key: 'MontpellierH',
    siglum_name: 'MontpellierH',
    filename: 'montpellierh.xml',
    canEdit: true,
    literatureType: 'Primary',
    mainLanguage: 'Occitan',
    corpus: 'Medicine',
    digital: 'Yes',
    updated: '2026-06-12',
  },
  {
    key: 'ParisBnF',
    siglum_name: 'ParisBnF',
    filename: 'parisbnf.xml',
    canEdit: true,
    literatureType: 'Primary',
    mainLanguage: 'French',
    corpus: 'Law',
    digital: 'No',
    updated: '2026-05-28',
  },
  {
    key: 'FlorenceLaur',
    siglum_name: 'FlorenceLaur',
    filename: 'florencelaur.xml',
    canEdit: true,
    literatureType: 'Secondary',
    mainLanguage: 'Italian',
    corpus: 'Medicine',
    digital: 'Yes',
    updated: '2026-06-01',
  },
  {
    key: 'Toulouse8',
    siglum_name: 'Toulouse8',
    filename: 'toulousegasc.xml',
    canEdit: true,
    literatureType: 'Primary',
    mainLanguage: 'Gascon',
    corpus: 'Law',
    digital: 'No',
    updated: '2026-04-19',
  },
]

function App() {
  const [tableData, setTableData] = useState(INITIAL_DATA);
  const [modalState, setModalState] = useState({ open: false, mode: "add", siglumName: null });

  const openAdd = useCallback(() => {
    setModalState({ open: true, mode: "add", siglumName: null });
  }, []);

  const openEdit = useCallback((row) => {
    setModalState({ open: true, mode: "edit", siglumName: row.siglum_name });
  }, []);

  const closeModal = useCallback(() => {
    setModalState((s) => ({ ...s, open: false }));
  }, []);

  const handleSaved = useCallback((res) => {
    if (!res) return;
    setTableData(prev => {
      const exists = prev.find(item => item.siglum_name === res.siglum_name);
      if (exists) {
        return prev.map(item => item.siglum_name === res.siglum_name ? { ...item, updated: new Date().toISOString().split('T')[0] } : item);
      } else {
        return [{
          key: res.siglum_name,
          siglum_name: res.siglum_name,
          filename: res.filename || `${res.siglum_name.toLowerCase()}.xml`,
          canEdit: true,
          literatureType: 'Primary',
          mainLanguage: 'Unknown',
          corpus: 'Custom',
          digital: 'No',
          updated: new Date().toISOString().split('T')[0],
        }, ...prev];
      }
    });
  }, []);

  return (
    <>
      {/* Top Nav Bar */}
      <nav className="top-nav">
        <div className="top-nav-left">
          <div className="top-nav-logo">A</div>
          <div className="top-nav-title">
            <span className="top-nav-title-main">ALMA Factory</span>
            <span className="top-nav-title-sub">BIB FACTORY · SIGLA</span>
          </div>
        </div>
        <div className="top-nav-right">
          <span className="nav-dot light-blue">Entry</span>
          <span className="nav-dot blue">Text</span>
          <span className="nav-dot dark-blue">Article</span>
          <span className="nav-dot blue" style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '12px' }}>Bib</span>
          <span className="nav-dot gray">LD</span>
          <span className="nav-dot green">LOD</span>
        </div>
      </nav>

      {/* Main Page Content */}
      <main className="app-shell page-container">
        <header className="app-header">
          <div className="app-header-text">
            <p className="eyebrow">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22h14a2 2 0 0 0 2-2V7.5L14.5 2H6a2 2 0 0 0-2 2v4"/><polyline points="14 2 14 8 20 8"/><path d="M2 15h10"/><path d="M6 12v6"/><path d="M10 12v6"/></svg>
              BIB FACTORY
            </p>
            <h1>Sigla</h1>
            <p className="app-subtitle">
              Manage the manuscript and edition sigla of the ALMA corpus. Edit the underlying TEI-style XML with building blocks and a live preview, or create a new siglum entry.
            </p>
          </div>
          <div>
            <Button type="primary" onClick={openAdd} style={{ backgroundColor: '#3b5998' }}>
              <Plus size={16} className="mb-1 me-1" /> Add Siglum
            </Button>
          </div>
        </header>

        <SiglumTable dataSource={tableData} onOpenEdit={openEdit} />

        <SiglumModal
          open={modalState.open}
          mode={modalState.mode}
          siglumName={modalState.siglumName}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      </main>
    </>
  )
}

export default App
