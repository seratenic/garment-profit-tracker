"use client";
import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import CloudWorkspace from "./workspace";
import {LockKeyhole,ArrowRight,LoaderCircle,ShieldCheck} from "lucide-react";

export default function Home(){
 const [session,setSession]=useState<any>(null);
 const [loading,setLoading]=useState(true);
 const [username,setUsername]=useState("Goku");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");

 useEffect(()=>{
  if(!supabase){setLoading(false);return}
  let active=true;
  supabase.auth.getSession().then(({data})=>{if(active){setSession(data.session);setLoading(false)}});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>setSession(nextSession));
  return()=>{active=false;subscription.unsubscribe()};
 },[]);

 async function submit(e:React.FormEvent){
  e.preventDefault();
  if(!supabase)return;
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/login",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({username,password})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||"Unable to sign in. Check your username and password.");
   const {error}=await supabase.auth.setSession({
    access_token:result.access_token,
    refresh_token:result.refresh_token
   });
   if(error)throw error;
  }catch(err:any){
   setMessage(err.message||"Unable to sign in. Please try again.");
  }finally{setBusy(false)}
 }

 if(loading)return <div className="auth-shell"><div className="auth-card"><LoaderCircle className="spin"/> Loading secure workspace…</div></div>;
 if(session)return <CloudWorkspace session={session}/>;
 return <main className="auth-shell"><section className="auth-card">
  <div className="auth-brand"><b>G</b><span>GARMENT<small>PROFIT TRACKER</small></span></div>
  <div className="auth-kicker"><LockKeyhole size={14}/> PRIVATE BUSINESS WORKSPACE</div>
  <h1>Welcome back.</h1>
  <p className="auth-copy">Sign in to manage supplier deliveries, payments and expected profit.</p>
  {!supabase?<div className="auth-alert">Supabase configuration is missing. Check the Vercel Preview environment variables.</div>:<form onSubmit={submit}>
   <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} required autoComplete="username" autoCapitalize="none"/></label>
   <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required autoComplete="current-password"/></label>
   {message&&<div className="auth-alert" role="alert">{message}</div>}
   <button className="action wide" disabled={busy||!username.trim()||!password}>{busy?<LoaderCircle className="spin" size={17}/>:<ArrowRight size={17}/>} Sign in</button>
  </form>}
  <div className="auth-security"><ShieldCheck size={15}/> Private access · Your business records remain protected.</div>
 </section><p className="auth-foot">GARMENT PROFIT TRACKER · ETB</p></main>
}
