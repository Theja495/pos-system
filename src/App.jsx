import { useState } from 'react';
import { LayoutDashboard, Package, Tags, Users, Store, Smartphone, ShieldCheck, ReceiptText, ScanBarcode, Sprout, RefreshCcw, Boxes, Settings, Search, Bell, ChevronDown, Menu, CircleHelp } from 'lucide-react';

const nav = [
 ['OVERVIEW'],['Dashboard',LayoutDashboard],['MANAGEMENT'],['Products',Package],['Categories',Tags],['Customers',Users],['Shops',Store],['POS Devices',Smartphone],
 ['CONFIGURATION'],['Users & Roles',ShieldCheck],['Receipt Designer',ReceiptText],['Barcode & Labels',ScanBarcode],['Product Care Guides',Sprout],
 ['OPERATIONS'],['Sales & Receipts',ReceiptText],['Exchanges & Refunds',RefreshCcw],['Inventory',Boxes],['SYSTEM'],['Settings',Settings]
];
const modules = [
 ['Products','Manage product records and details',Package],['Customers','View and manage customer records',Users],['Users & Roles','Control access and permissions',ShieldCheck],
 ['Receipt Designer','Configure receipt layouts',ReceiptText],['Barcode & Labels','Create and print product labels',ScanBarcode],['Product Care Guides','Manage QR-linked care information',Sprout]
];
export default function App(){
 const [active,setActive]=useState('Dashboard'); const [menuOpen,setMenuOpen]=useState(false);
 return <div className="shell">
  <aside className={`sidebar ${menuOpen?'open':''}`}>
   <div className="brand"><div className="mark">P</div><div><b>POS System</b><small>BACK OFFICE</small></div></div>
   <div className="workspace"><i/> Main Workspace <ChevronDown size={15}/></div>
   <nav>{nav.map((item,i)=>{if(item.length===1)return <div className="nav-title" key={i}>{item[0]}</div>;const Icon=item[1];return <button key={item[0]} className={active===item[0]?'nav active':'nav'} onClick={()=>{setActive(item[0]);setMenuOpen(false)}}><Icon size={18}/>{item[0]}</button>;})}</nav>
   <div className="help"><CircleHelp size={17}/> Help & support</div>
  </aside>
  <main className="main">
   <header className="top"><button className="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="right"><button className="bell"><Bell size={18}/></button><div className="avatar">A</div><div className="user"><b>Administrator</b><small>System admin</small></div><ChevronDown size={15}/></div></header>
   <section className="content"><div className="heading"><div><small>WORKSPACE OVERVIEW</small><h1>{active}</h1><p>Manage your POS operations from one place.</p></div><span className="chip">POS Back Office</span></div>
   {active==='Dashboard'?<>
    <div className="hero"><div><small>WELCOME TO YOUR WORKSPACE</small><h2>Your business, at a glance.</h2><p>Your central place to manage products, users, receipts and POS operations.</p></div><div className="hero-art"><div className="ring r1"/><div className="ring r2"/><div className="glass"><LayoutDashboard size={28}/><b>POS</b></div></div></div>
    <div className="section-head"><div><h3>Workspace modules</h3><p>Choose a module to get started</p></div><label><Search size={16}/><input placeholder="Search modules..."/></label></div>
    <div className="grid">{modules.map(([name,desc,Icon])=><button className="module" key={name} onClick={()=>setActive(name)}><span className="module-icon"><Icon size={20}/></span><span className="module-copy"><b>{name}</b><small>{desc}</small></span><span className="arrow">↗</span></button>)}</div>
    <div className="notice"><i/><div><b>Project initialized</b><p>This is the initial Back Office interface. Laravel backend services and PostgreSQL database will be connected in the next development stages.</p></div></div>
   </>:<div className="empty"><div className="empty-icon"><Settings size={24}/></div><h2>{active}</h2><p>This module is prepared in the navigation. Its functionality will be implemented in the next development stage.</p><button onClick={()=>setActive('Dashboard')}>Back to dashboard</button></div>}
   </section>
  </main>
 </div>;
}
