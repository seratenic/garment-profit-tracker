import {NextRequest,NextResponse} from "next/server";

export const runtime="nodejs";

export async function POST(request:NextRequest){
 try{
  const body=await request.json();
  const username=typeof body?.username==="string"?body.username.trim():"";
  const password=typeof body?.password==="string"?body.password:"";
  const expectedUsername=process.env.LOGIN_USERNAME;
  const email=process.env.LOGIN_EMAIL;
  const supabaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if(!expectedUsername||!email||!supabaseUrl||!supabaseKey){
   return NextResponse.json({error:"Login is not configured. Please contact the administrator."},{status:503});
  }
  if(!username||!password||password.length>256){
   return NextResponse.json({error:"Enter your username and password."},{status:400});
  }
  if(username.toLocaleLowerCase()!==expectedUsername.trim().toLocaleLowerCase()){
   return NextResponse.json({error:"Invalid username or password."},{status:401});
  }

  const authUrl=new URL("/auth/v1/token",supabaseUrl);
  authUrl.searchParams.set("grant_type","password");
  const authResponse=await fetch(authUrl,{
   method:"POST",
   headers:{"Content-Type":"application/json","apikey":supabaseKey},
   body:JSON.stringify({email,password}),
   cache:"no-store"
  });
  const authData=await authResponse.json().catch(()=>({}));
  if(!authResponse.ok||!authData.access_token||!authData.refresh_token){
   return NextResponse.json({error:"Invalid username or password."},{status:401});
  }
  return NextResponse.json({
   access_token:authData.access_token,
   refresh_token:authData.refresh_token
  },{headers:{"Cache-Control":"no-store, private"}});
 }catch{
  return NextResponse.json({error:"Unable to sign in right now. Please try again."},{status:400});
 }
}
