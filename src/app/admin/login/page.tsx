import type { Metadata } from 'next';
import {Suspense} from 'react';
import Link from 'next/link';
import { BookOpen, ShieldCheck } from 'lucide-react';
import LoginForm from './login-form';
export const metadata:Metadata={title:'Admin login',robots:{index:false,follow:false}};
export default function LoginPage(){return <main lang="en" className="admin-auth"><div className="auth-story"><Link href="/" className="brand"><span className="brand-mark"><BookOpen size={25}/><i>◆</i></span><span><b>வெற்றிவேல்</b><small>மின்னூலகம்</small></span></Link><div className="auth-story-copy"><span className="section-kicker">THE STORE DESK</span><h1>A thoughtful<br/>store starts <em>here.</em></h1><p>Manage your books, orders and reader experience in one calm, secure workspace.</p></div><div className="auth-secure"><ShieldCheck size={16}/> Private administrator access</div></div><section className="auth-panel"><Suspense fallback={<div className="login-card">Loading secure sign-in…</div>}><LoginForm/></Suspense></section></main>}
