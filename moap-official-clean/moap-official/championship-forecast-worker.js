import { forecastSeason } from "./championship-forecast.js";
self.onmessage=({data})=>{
 try{self.postMessage({ok:true,result:forecastSeason(data.state,data.season,data.options)});}
 catch(error){self.postMessage({ok:false,error:String(error?.message||error)});}
};
