"use client";
import {useState} from "react";
import * as XLSX from "xlsx";
import {supabase} from "@/lib/supabase";
import {FileSpreadsheet,Upload,CheckCircle2,AlertTriangle,LoaderCircle} from "lucide-react";
type Supplier={id:string;name:string};
type DRow={delivery_date:string;item:string;code:string|null;qty:number;unit_price:number;notes:string|null;source_row:number};
type PRow={payment_date:string;amount:number;notes:string|null;source_row:number};
type Parsed={deliveries:DRow[];payments:PRow[];flags:any[];issues:string[];hash:string;fileName:string};
const num=(v:any)=>{if(typeof v==="number")return v;return Number(String(v??"").replace(/,/g,"").trim())};
function dateValue(v:any):string{
 if(v instanceof Date&&!isNaN(v.getTime()))return v.toISOString().slice(0,10);
 if(typeof v==="number"&&v>1000){const p=XLSX.SSF.parse_date_code(v);if(p)return [p.y,String(p.m).padStart(2,"0"),String(p.d).padStart(2,"0")].join("-")}
 const s=String(v??"").trim();if(!s)return "";
 let m=s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);if(m)return [m[3],m[2].padStart(2,"0"),m[1].padStart(2,"0")].join("-");
 m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return [m[1],m[2].padStart(2,"0"),m[3].padStart(2,"0")].join("-");
 const d=new Date(s);return isNaN(d.getTime())?"":d.toISOString().slice(0,10);
}
function readRows(wb:XLSX.WorkBook,name:string){const sheet=wb.Sheets[name];if(!sheet)return[];return XLSX.utils.sheet_to_json<any[]>(sheet,{header:1,raw:true,defval:""}).map((r:any[])=>r)}
function col(headers:any[],name:string){return headers.findIndex(h=>String(h??"").trim().toLowerCase()===name.toLowerCase())}
async function sha256(buf:ArrayBuffer){const digest=await crypto.subtle.digest("SHA-256",buf);return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,"0")).join("")}
export default function HistoricalImport({userId,suppliers,onImported}:{userId:string;suppliers:Supplier[];onImported:()=>void}){
 const [supplier,setSupplier]=useState(""),[parsed,setParsed]=useState<Parsed|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[duplicate,setDuplicate]=useState(false);
 async function choose(file?:File){if(!file||!supabase)return;setBusy(true);setMessage("");setParsed(null);setDuplicate(false);
 try{
  const buf=await file.arrayBuffer(),hash=await sha256(buf),wb=XLSX.read(buf,{type:"array",cellDates:true});
  const issues:string[]=[],deliveries:DRow[]=[],payments:PRow[]=[];
  const rawD=readRows(wb,"Deliveries");if(!rawD.length)throw new Error("The workbook has no Deliveries sheet.");
  const dh=rawD[0],di=col(dh,"Date"),ii=col(dh,"Item"),ci=col(dh,"CODE"),qi=col(dh,"Qty"),bi=col(dh,"Unit price"),ni=col(dh,"Notes");
  if([di,ii,qi,bi].some(i=>i<0))throw new Error("Deliveries sheet is missing one of the required columns: Date, Item, Qty, Unit price.");
  rawD.slice(1).forEach((r:any[],idx:number)=>{if(!r.some(v=>String(v??"").trim()))return;const source_row=idx+2,d= dateValue(r[di]),item=String(r[ii]??"").trim(),qty=num(r[qi]),unit_price=num(r[bi]);if(!d||!item||!Number.isInteger(qty)||qty<=0||!Number.isFinite(unit_price)||unit_price<0){issues.push("Deliveries row "+source_row+": invalid date, item, quantity or unit price.");return}deliveries.push({delivery_date:d,item,code:ci<0?null:String(r[ci]??"").trim()||null,qty,unit_price,notes:ni<0?null:String(r[ni]??"").trim()||null,source_row})});
  const rawP=readRows(wb,"Payments");if(!rawP.length)issues.push("Payments sheet is missing.");else{const ph=rawP[0],di2=col(ph,"Date"),ai=col(ph,"Amount"),ni2=col(ph,"Notes");if(di2<0||ai<0)issues.push("Payments sheet is missing Date or Amount columns.");else rawP.slice(1).forEach((r:any[],idx:number)=>{if(!r.some(v=>String(v??"").trim()))return;const source_row=idx+2,d=dateValue(r[di2]),amount=num(r[ai]);if(!d||!Number.isFinite(amount)||amount<=0){issues.push("Payments row "+source_row+": invalid date or amount.");return}payments.push({payment_date:d,amount,notes:ni2<0?null:String(r[ni2]??"").trim()||null,source_row})})}
  const rawF=readRows(wb,"Flags"),flags:any[]=[];if(rawF.length){const headers=rawF[0];rawF.slice(1).forEach((r:any[],idx:number)=>{if(!r.some(v=>String(v??"").trim()))return;const o:any={};headers.forEach((h:any,i:number)=>{o[String(h??"Column "+(i+1))]=r[i] instanceof Date?r[i].toISOString().slice(0,10):r[i]});if(!o["Source row"])o["Source row"]=idx+2;flags.push(o)})}
  if(!deliveries.length)issues.push("No valid delivery rows were found.");if(!payments.length)issues.push("No valid payment rows were found.");
  const next={deliveries,payments,flags,issues,hash,fileName:file.name};setParsed(next);
  const {data,error}=await supabase.from("import_batches").select("id,status").eq("user_id",userId).eq("file_sha256",hash).maybeSingle();
  if(error)throw error;if(data){setDuplicate(true);setMessage("This exact workbook has already been imported (batch "+data.id.slice(0,8)+").")}
 }catch(e:any){setMessage(e.message||"Unable to read workbook.")}finally{setBusy(false)}
 }
 async function confirm(){if(!supabase||!parsed||!supplier||parsed.issues.length||duplicate)return;setBusy(true);setMessage("");
 const {data,error}=await supabase.rpc("confirm_garment_historical_import",{p_file_name:parsed.fileName,p_file_sha256:parsed.hash,p_supplier_id:supplier,p_delivery_rows:parsed.deliveries,p_payment_rows:parsed.payments,p_flags:parsed.flags});
 if(error)setMessage(error.message);else if(data?.status==="duplicate"){setDuplicate(true);setMessage("This workbook was already imported. No duplicate records were created.")}else{setMessage("Import complete: "+data.deliveries+" deliveries, "+data.delivery_lines+" delivery lines and "+data.payments+" payments. Purchase total "+Number(data.purchase_total).toLocaleString()+" ETB; payments "+Number(data.payment_total).toLocaleString()+" ETB.");setParsed(null);onImported()}
 setBusy(false)}
 return <div className="card import-panel"><div className="import-title"><FileSpreadsheet/><div><h3>Historical Excel import</h3><p>Review the workbook before importing. Nothing is saved until you confirm.</p></div></div>
 <label>Supplier account</label><select value={supplier} onChange={e=>setSupplier(e.target.value)}><option value="">Choose the supplier for these records</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
 <label className="file-drop"><Upload/><b>{busy?"Reading workbook…":"Choose Excel workbook"}</b><span>HAMID DAO workbook · .xlsx or .xls</span><input type="file" accept=".xlsx,.xls" onChange={e=>choose(e.target.files?.[0])}/></label>
 {message&&<div className={message.startsWith("Import complete")?"import-success":"auth-alert"}>{message}</div>}
 {parsed&&<><div className="import-stats"><Metric label="Delivery rows" value={parsed.deliveries.length.toLocaleString()}/><Metric label="Delivery dates" value={new Set(parsed.deliveries.map(x=>x.delivery_date)).size.toLocaleString()}/><Metric label="Payments" value={parsed.payments.length.toLocaleString()}/><Metric label="Source flags" value={parsed.flags.length.toLocaleString()}/></div><div className="import-totals"><span>Purchase value</span><b>{(parsed.deliveries.reduce((a,r)=>a+r.qty*r.unit_price,0)).toLocaleString("en-ET",{maximumFractionDigits:2})} ETB</b><span>Payment total</span><b>{parsed.payments.reduce((a,r)=>a+r.amount,0).toLocaleString("en-ET",{maximumFractionDigits:2})} ETB</b></div><div className="import-preview"><b>Preview (first 6 delivery rows)</b>{parsed.deliveries.slice(0,6).map(r=><div key={r.source_row}><span>{r.delivery_date} · {r.item} {r.code?("("+r.code+")"):""}</span><strong>{r.qty} × {r.unit_price.toLocaleString()}</strong></div>)}</div>{parsed.flags.length>0&&<div className="notice"><AlertTriangle/><div><b>{parsed.flags.length} source flag(s) will be preserved</b><small>{parsed.flags.map(f=>String(f.Issue||"Workbook note")).join(" · ")}</small></div></div>}{parsed.issues.length>0&&<div className="auth-alert">{parsed.issues.slice(0,8).map(x=><div key={x}>{x}</div>)}</div>}{duplicate&&<div className="import-success">Duplicate protection: this file has already been imported.</div>}<button className="action wide" onClick={confirm} disabled={busy||!supplier||parsed.issues.length>0||duplicate}>{busy?<LoaderCircle className="spin"/>:<CheckCircle2/>} Confirm and import records</button></>}
 </div>
}
function Metric({label,value}:{label:string;value:string}){return <div><small>{label}</small><b>{value}</b></div>}
