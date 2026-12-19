module.exports = async function handler(req,res){
  if(req.method!=="POST")return res.status(405).json({ok:false,error:"Method not allowed"});
  const token=process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_CHAT_ID;
  if(!token||!chat)return res.status(400).json({ok:false,error:"Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Vercel Project Settings → Environment Variables."});
  try{
    const r=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{
      method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({chat_id:chat,text:"ArbScope Pro test alert: Telegram connection is working."})
    });
    if(!r.ok)throw new Error("Telegram HTTP "+r.status);
    return res.status(200).json({ok:true});
  }catch(e){return res.status(502).json({ok:false,error:e.message});}
};
