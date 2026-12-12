"use client";

import { useMemo, useState } from "react";
import { Bell, Boxes, ClipboardList, LayoutDashboard, MessageCircle, Plus, Search, Settings, Users, X } from "lucide-react";

type OrderStatus = "Pending" | "In progress" | "Done";
type Order = { id: string; customer: string; item: string; qty: number; due: string; status: OrderStatus; assigned: string; notes: string };

const starterOrders: Order[] = [
  { id:"KU-001", customer:"John Mwangi", item:"Black formal trousers", qty:20, due:"2026-12-18", status:"In progress", assigned:"Designer", notes:"Formal fit, black fabric." },
  { id:"KU-002", customer:"Mary Wanjiku", item:"Corporate shirts", qty:35, due:"2026-12-19", status:"Pending", assigned:"Labelling officer", notes:"White shirts with logo." },
  { id:"KU-003", customer:"Green Valley School", item:"School uniforms", qty:60, due:"2026-12-20", status:"Done", assigned:"Production team", notes:"Primary section uniforms." }
];

const nav = [
  ["Dashboard", LayoutDashboard], ["Orders", ClipboardList], ["Messages", MessageCircle],
  ["Catalogue", Boxes], ["Team", Users]
] as const;

export default function Home() {
  const [section, setSection] = useState("Dashboard");
  const [orders, setOrders] = useState<Order[]>(starterOrders);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState("KU-001");
  const [showForm, setShowForm] = useState(false);
  const [customer, setCustomer] = useState("");
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("1");
  const [due, setDue] = useState("");
  const [notes, setNotes] = useState("");
  const [catalog, setCatalog] = useState(["Corporate shirts","Dustcoats","Reflectors","Overalls","School uniforms","Puff jackets","Chef jackets","Security uniforms","Campaign T-shirts","Gowns","Jerseys"]);
  const [newCatalog, setNewCatalog] = useState("");
  const [teamMessage, setTeamMessage] = useState("");
  const [messages, setMessages] = useState(["Welcome to Klasic Workflow. Team chat will be connected to the shared database during setup."]);
  const active = orders.find(o => o.id === selected) ?? orders[0];
  const visible = useMemo(() => orders.filter(o =>
    (filter === "All" || o.status === filter) &&
    `${o.id} ${o.customer} ${o.item}`.toLowerCase().includes(query.toLowerCase())
  ), [orders, filter, query]);

  function createOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!customer.trim() || !item.trim() || Number(qty) < 1 || !due) return;
    const id = `KU-${String(orders.length + 1).padStart(3,"0")}`;
    const next: Order = { id, customer: customer.trim(), item: item.trim(), qty: Number(qty), due, status:"Pending", assigned:"Unassigned", notes };
    setOrders(prev => [next, ...prev]); setSelected(id); setShowForm(false);
    setCustomer(""); setItem(""); setQty("1"); setDue(""); setNotes(""); setSection("Orders");
  }

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">K</div><div><b>KLASIC WORKFLOW</b><small>KLASIC UNIWEAR</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([name, Icon]) => <button key={name} className={`nav-item ${section===name?"active":""}`} onClick={()=>setSection(name)}><Icon size={18}/>{name}</button>)}
      <div className="sidebar-bottom"><Settings size={17}/> <span>Workspace settings</span></div>
    </aside>

    <section className="main">
      <header className="topbar"><div className="mobile-brand">KLASIC WORKFLOW</div><div className="crumb">Workspace <span>/</span> {section}</div><div className="top-actions"><button className="icon-button" aria-label="Notifications"><Bell size={19}/><i/></button><div className="avatar">A</div><div className="admin-label"><b>Administrator</b><small>Admin account</small></div></div></header>
      <div className="content">
        {section==="Dashboard" && <>
          <div className="heading-row"><div><p className="eyebrow">OVERVIEW</p><h1>Good day, Admin.</h1><p className="muted">Here’s what’s happening at Klasic Uniwear.</p></div><button className="primary" onClick={()=>{setSection("Orders");setShowForm(true)}}><Plus size={17}/> New order</button></div>
          <div className="stats">
            <Stat label="Total orders" value={orders.length} tone="green"/>
            <Stat label="In progress" value={orders.filter(o=>o.status==="In progress").length} tone="blue"/>
            <Stat label="Pending" value={orders.filter(o=>o.status==="Pending").length} tone="amber"/>
            <Stat label="Completed" value={orders.filter(o=>o.status==="Done").length} tone="green"/>
          </div>
          <div className="panel"><div className="panel-head"><div><h2>Recent orders</h2><p className="muted">Latest customer orders and their progress.</p></div><button className="text-button" onClick={()=>setSection("Orders")}>View all orders →</button></div><OrderTable orders={orders.slice(0,5)} onSelect={(id)=>{setSelected(id);setSection("Orders")}}/></div>
        </>}

        {section==="Orders" && <><div className="heading-row"><div><p className="eyebrow">PRODUCTION TRACKER</p><h1>Orders</h1><p className="muted">Create, assign and track customer orders.</p></div><button className="primary" onClick={()=>setShowForm(v=>!v)}><Plus size={17}/> New order</button></div>
          {showForm && <form className="panel form-grid" onSubmit={createOrder}><div className="panel-head full"><div><h2>Place a new order</h2><p className="muted">Enter the customer and production details.</p></div><button type="button" className="icon-button" onClick={()=>setShowForm(false)}><X size={18}/></button></div>
            <Field label="Customer name"><input required value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Customer full name"/></Field>
            <Field label="Item / product"><input required value={item} onChange={e=>setItem(e.target.value)} placeholder="e.g. Black formal trousers"/></Field>
            <Field label="Quantity"><input required type="number" min="1" value={qty} onChange={e=>setQty(e.target.value)}/></Field>
            <Field label="Due date"><input required type="date" value={due} onChange={e=>setDue(e.target.value)}/></Field>
            <Field label="Instructions" full><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Fabric, colour, sizes, branding, measurements..."/></Field>
            <div className="full"><button className="primary" type="submit">Save order</button></div>
          </form>}
          <div className="toolbar"><div className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search order, customer or item"/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Pending</option><option>In progress</option><option>Done</option></select></div>
          <div className="panel"><OrderTable orders={visible} onSelect={setSelected}/></div>
          {active && <div className="panel detail"><div className="panel-head"><div><p className="eyebrow">{active.id}</p><h2>{active.item}</h2><p className="muted">{active.customer} · {active.qty} pieces · Due {active.due}</p></div><Status status={active.status}/></div><p className="detail-notes">{active.notes || "No special instructions added."}</p><div className="detail-grid"><Field label="Overall status"><select value={active.status} onChange={e=>setOrders(old=>old.map(o=>o.id===active.id?{...o,status:e.target.value as OrderStatus}:o))}><option>Pending</option><option>In progress</option><option>Done</option></select></Field><Field label="Assigned to"><select value={active.assigned} onChange={e=>setOrders(old=>old.map(o=>o.id===active.id?{...o,assigned:e.target.value}:o))}><option>Unassigned</option><option>Designer</option><option>Labelling officer</option><option>Production team</option><option>Manager</option></select></Field></div><p className="hint">This starter preview stores changes in the current browser session. Shared saving and staff notifications are enabled after Supabase setup.</p></div>}
        </>}

        {section==="Messages" && <><div className="heading-row"><div><p className="eyebrow">TEAM COMMUNICATION</p><h1>Messages</h1><p className="muted">Team chat and order-specific conversations.</p></div></div><div className="panel chat-panel"><div className="chat-title"><MessageCircle/><div><b>General team chat</b><small>Workspace conversation</small></div></div><div className="chat-body">{messages.map((m,i)=><div className="bubble" key={i}>{m}<small>Admin · Just now</small></div>)}</div><form className="chat-compose" onSubmit={e=>{e.preventDefault();if(teamMessage.trim()){setMessages(old=>[...old,teamMessage.trim()]);setTeamMessage("")}}}><input value={teamMessage} onChange={e=>setTeamMessage(e.target.value)} placeholder="Write a message..."/><button className="primary">Send</button></form><p className="hint">Live messaging, @mentions and per-order chat will connect to the shared database in the next setup stage.</p></div></>}

        {section==="Catalogue" && <><div className="heading-row"><div><p className="eyebrow">PRODUCTS & SERVICES</p><h1>Item catalogue</h1><p className="muted">Maintain the items staff can add to orders.</p></div></div><div className="panel"><form className="add-row" onSubmit={e=>{e.preventDefault();if(newCatalog.trim()){setCatalog(old=>[...old,newCatalog.trim()]);setNewCatalog("")}}}><input value={newCatalog} onChange={e=>setNewCatalog(e.target.value)} placeholder="Add a product or service"/><button className="primary"><Plus size={16}/> Add item</button></form>{catalog.map((c,i)=><div className="catalog-row" key={`${c}-${i}`}><span>{c}</span><button className="delete" onClick={()=>setCatalog(old=>old.filter((_,j)=>j!==i))}>Remove</button></div>)}</div></>}

        {section==="Team" && <><div className="heading-row"><div><p className="eyebrow">PEOPLE & PERMISSIONS</p><h1>Team</h1><p className="muted">Staff accounts and role management.</p></div></div><div className="panel"><div className="staff-row"><div className="avatar">A</div><div><b>Administrator</b><small>Full access · You</small></div><span className="pill done">Admin</span></div>{["Order clerk","Designer","Labelling officer","Production team","Manager"].map(role=><div className="staff-row" key={role}><div className="avatar pale">{role[0]}</div><div><b>{role}</b><small>Role template · Invite staff after account setup</small></div><span className="pill">Not invited</span></div>)}<p className="hint">Staff invitations, individual passwords and role-based permissions will be configured before launch.</p></div></>}
      </div>
    </section>
  </main>;
}

function Stat({label,value,tone}:{label:string;value:number;tone:string}) { return <div className="stat"><div className={`stat-icon ${tone}`}><ClipboardList size={19}/></div><small>{label}</small><strong>{value}</strong></div>; }
function Field({label,children,full=false}:{label:string;children:React.ReactNode;full?:boolean}) { return <label className={`field ${full?"full":""}`}><span>{label}</span>{children}</label>; }
function Status({status}:{status:OrderStatus}) { return <span className={`pill ${status==="Done"?"done":status==="In progress"?"progress":"pending"}`}>{status}</span>; }
function OrderTable({orders,onSelect}:{orders:Order[];onSelect:(id:string)=>void}) {
  return <div className="table-wrap"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEM</th><th>QTY</th><th>DUE DATE</th><th>STATUS</th></tr></thead><tbody>{orders.map(o=><tr key={o.id} onClick={()=>onSelect(o.id)}><td className="order-id">{o.id}</td><td>{o.customer}</td><td>{o.item}</td><td>{o.qty}</td><td>{o.due}</td><td><Status status={o.status}/></td></tr>)}</tbody></table>{orders.length===0&&<p className="empty">No matching orders found.</p>}</div>;
}
