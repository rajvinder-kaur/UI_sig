import React, { useState, useMemo } from "react";
import { Table, Input, Button, Tooltip } from "antd";
import { Pencil, FileText, Search } from "lucide-react";

export default function SiglumTable({ dataSource, onOpenEdit }) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredData = useMemo(() => {
    if (!searchQuery) return dataSource;
    const lowerQuery = searchQuery.toLowerCase();
    return dataSource.filter(row => 
      (row.siglum_name && row.siglum_name.toLowerCase().includes(lowerQuery)) ||
      (row.mainLanguage && row.mainLanguage.toLowerCase().includes(lowerQuery))
    );
  }, [dataSource, searchQuery]);

  const columns = [
    {
      title: "Siglum",
      dataIndex: "siglum_name",
      key: "siglum_name",
      render: (text, row) => (
        <div>
          <div className="siglum-name">{text}</div>
          <div className="siglum-filename">
            <FileText size={12} /> {row.filename}
          </div>
        </div>
      ),
    },
    {
      title: "Edit",
      key: "edit",
      width: 100,
      render: (_, row) =>
        row.canEdit === false ? (
          <Tooltip title="You do not have permission to edit this siglum.">
            <Button className="btn-edit" disabled icon={<Pencil size={12} />}>
              Edit
            </Button>
          </Tooltip>
        ) : (
          <Button 
            className="btn-edit" 
            onClick={() => onOpenEdit(row)}
            icon={<Pencil size={12} />}
          >
            Edit
          </Button>
        ),
    },
    {
      title: "Literature",
      dataIndex: "literatureType",
      key: "literatureType",
      render: (text) => {
        const pClass = text.toLowerCase() === 'primary' ? 'pill-primary' : 'pill-secondary';
        return <span className={pClass}>{text}</span>;
      },
    },
    {
      title: "Language",
      dataIndex: "mainLanguage",
      key: "mainLanguage",
    },
    {
      title: "Corpus",
      dataIndex: "corpus",
      key: "corpus",
    },
    {
      title: "Digital",
      dataIndex: "digital",
      key: "digital",
      render: (text) => {
        if (text === 'Yes') return <span className="pill-yes">Yes</span>;
        return <span className="text-no">No</span>;
      },
    },
    {
      title: "Last modified",
      dataIndex: "updated",
      key: "updated",
      render: (text) => <span style={{ color: '#64748b', fontSize: '12px' }}>{text}</span>
    }
  ];

  return (
    <div>
      <div className="table-controls">
        <Input 
          className="table-search" 
          placeholder="Search sigla by name or language..." 
          prefix={<Search size={16} color="#94a3b8" />} 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          allowClear
        />
        <span className="table-count">{filteredData.length} of {dataSource.length} sigla</span>
      </div>

      <Table 
        className="custom-table"
        columns={columns} 
        dataSource={filteredData} 
        rowKey="siglum_name" 
        pagination={false}
      />
    </div>
  );
}

