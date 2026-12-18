'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useState} from 'react';
import {Activity,ArrowLeft,BarChart3,BookOpen,Boxes,ChevronDown,ChevronLeft,ChevronRight,CircleDollarSign,ClipboardList,Contact,Gift,LayoutDashboard,LogOut,Menu,MessageSquare,Package,PanelLeftClose,PanelLeftOpen,Search,Settings,Store,Tags,UserRound,Wallet,Bell} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';

const nav=[
  {label:'MAIN',items:[['Dashboard','/admin',LayoutDashboard],['Analytics','/admin/analytics',BarChart3]]},
  {label:'CATALOGUE',items:[['Products','/admin/products',BookOpen],['Categories','/admin/categories',Boxes],['Offers','/admin/offers',Gift],['Coupons','/admin/coupons',Tags],['Banners','/admin/banners',PanelLeftOpen]]},
  {label:'SALES',items:[['Orders','/admin/orders',Package],['Customers','/admin/customers',Contact],['Payments','/admin/payments',Wallet]]},
  {label:'ENGAGEMENT',items:[['Reviews','/admin/reviews',MessageSquare],['Comments','/admin/comments',ClipboardList]]},
  {label:'SETTINGS',items:[['Store profile','/admin/store-profile',Store],['Admin profile','/admin/profile',UserRound],['Website settings','/admin/settings',Settings],['Activity logs','/admin/activity-logs',Activity]]},
] as const;
const pageNames=Object.fromEntries(nav.flatMap(group=>group.items.map(([label,path])=>[path,label]))) as Record<string,string>;

export default function AdminShell({children,email,name}:{children:React.ReactNode;email:string;name:string}){
  const pathname=usePathname(),router=useRouter();
  const [collapsed,setCollapsed]=useState(false),[mobileOpen,setMobileOpen]=useState(false),[profileOpen,setProfileOpen]=useState(false),[search,setSearch]=useState(''),[busy,setBusy]=useState(false);
  const pageName=pageNames[pathname]??'Dashboard';
  async function logout(){setBusy(true);await createClient().auth.signOut();router.replace('/admin/login');router.refresh();}
  function doSearch(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const term=search.trim();if(term)router.push(`/admin/products?search=${encodeURIComponent(term)}`);}
  return <div lang="en" className={`admin-shell ${collapsed?'is-collapsed':''} ${mobileOpen?'mobile-open':''}`}>
    {mobileOpen&&<button className="admin-drawer-scrim" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <Link prefetch={false} href="/" className="admin-brand"><span className="brand-mark"><BookOpen size={22}/><i>◆</i></span><span><b>Vetrivel-EBook</b><small>ADMIN PANEL</small></span></Link>
      <div className="admin-user"><span className="admin-avatar">{(name||email).slice(0,1).toUpperCase()}</span><span><b>{name||'Administrator'}</b><small>{email}</small></span></div>
      <nav className="admin-nav">{nav.map(group=><div className="nav-group" key={group.label}><small>{group.label}</small>{group.items.map(([label,href,Icon])=><Link prefetch={false} key={href} href={href} title={collapsed?label:undefined} onClick={()=>setMobileOpen(false)} className={(pathname===href||href!='/admin'&&pathname.startsWith(href))?'active':''}><Icon size={18}/><span>{label}</span></Link>)}</div>)}</nav>
      <div className="admin-sidebar-bottom"><Link prefetch={false} href="/" title="View storefront"><ArrowLeft size={17}/><span>View Storefront</span></Link><button onClick={logout} disabled={busy} title="Sign out"><LogOut size={17}/><span>{busy?'Signing out…':'Sign out'}</span></button><button className="collapse-toggle" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'}>{collapsed?<ChevronRight size={16}/>:<ChevronLeft size={16}/>}</button></div>
    </aside>
    <div className="admin-main">
      <header className="admin-topbar">
        <div className="admin-top-left"><button className="icon-button sidebar-toggle" aria-label={mobileOpen?'Close menu':'Open menu'} onClick={()=>{if(window.matchMedia('(max-width: 760px)').matches)setMobileOpen(!mobileOpen);else setCollapsed(!collapsed)}}>{mobileOpen?<PanelLeftClose size={18}/>:<Menu size={19}/>}</button><div className="admin-breadcrumb"><span>Admin</span><ChevronRight size={13}/><b>{pageName}</b></div></div>
        <div className="admin-top-actions"><form className="admin-search-global" role="search" onSubmit={doSearch}><Search size={16}/><input aria-label="Search products" placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/></form><Link prefetch={false} className="icon-button notification-link" href="/admin/orders" aria-label="Orders and notifications"><Bell size={17}/></Link><Link prefetch={false} href="/" className="view-store">View Store <ArrowLeft size={14}/></Link><div className="profile-menu-wrap"><button className="admin-profile-toggle" onClick={()=>setProfileOpen(!profileOpen)} aria-expanded={profileOpen}><span className="admin-avatar">{(name||email).slice(0,1).toUpperCase()}</span><span>{name||'Admin'}</span><ChevronDown size={14}/></button>{profileOpen&&<div className="admin-profile-menu"><small>{email}</small><Link prefetch={false} href="/admin/profile" onClick={()=>setProfileOpen(false)}>Admin profile</Link><button onClick={logout} disabled={busy}><LogOut size={14}/> Sign out</button></div>}</div></div>
      </header>
      {children}
    </div>
  </div>
}
