//参考：https://api.beecld.com/

var whewsToken="";

//===========预警获取函数==============

function eew_url(){return "";}
function eew_method(){return "get";}
function eew_header(){return {/*"Accept":"application/json"*/};}
function eew_postdata(){return "";}
function eew_onsuccess(str_response){return {};}
function eew_onfail(num_errorcode){logger.error("eew_onfail: "+num_errorcode);}
function is_eew_data(url){return url==="";}


//=========地震历史数据获取函数=============

function history_url(){return "wss://api.beecld.com/ws/all?token="+whewsToken;}
function history_method(){return "websocket";}
function history_header(){return {/*"Accept":"application/json"*/};}
function history_postdata(){return "";}

//格式如下：
//  {shuju:[{id:"字符串型事件ID",
//          O_TIME:"YYYY-MM-DD HH:MM:SS格式发震时间",
//          EPI_LAT:"字符串型震中纬度",
//          EPI_LON:"字符串型震中经度",
//          EPI_DEPTH:数值型震源深度（公里）,
//          AUTO_FLAG:"字符串型自动测定标记，例如A，M等"
//          EQ_TYPE:"M",
//          M:"字符串型震级"
//          LOCATION_C:"字符串型震源地名称"},
//         {...},{...},{...},...
//        ]}
var last_history_data_array=[];
function history_onsuccess(str_response){
    var jsonArray=JSON.parse(str_response);
    if(!jsonArray.length){
        jsonArray=[jsonArray];
    }
    for(var json of jsonArray){
        if(json.Data===undefined){
            logger.info(str_response);
            continue;
        }
        if(!["jma","cwa","cenc","hko"].find(e=>json.source===e)){
            continue;
        }
        var item=json.Data;
        var converted={
            id:item.id,
            O_TIME:item.shockTime,
            EPI_LAT:item.latitude.toString(),
            EPI_LON:item.longitude.toString(),
            EPI_DEPTH:item.depth,
            //AUTO_FLAG:item.infoTypeName==="発表"?"M":item.infoTypeName,
            EQ_TYPE:"M",
            M:item.magnitude.toString(),
            LOCATION_C:"["+json.source.toUpperCase()+"]"+(item.maxIntensity?"<b>["+shindo_str(item.maxIntensity)+"]</b> ":"")+item.placeName,
            ttsLocation:item.placeName,
            ttsSource:json.source
        }
        switch(json.source){
        case "jma":
            converted.AUTO_FLAG=(item.infoTypeName==="発表"?"M":item.infoTypeName);
            converted.ttsVerb=(converted.AUTO_FLAG==="M"?"地震信息":converted.AUTO_FLAG);
            converted.O_TIME=msts_to_fmt(fmt_to_msts(converted.O_TIME+" UTC+9"));
            break;
        case "cenc":
            converted.AUTO_FLAG=(item.infoTypeName==="自动测定"?"(自动测定)":"M");
            converted.ttsVerb=(converted.AUTO_FLAG==="M"?"正式测定":"自动测定");
            converted.O_TIME=msts_to_fmt(fmt_to_msts(converted.O_TIME+" UTC+8"));
            break;
        default:
            converted.AUTO_FLAG="M";
            converted.ttsVerb="地震信息";
            converted.O_TIME=msts_to_fmt(fmt_to_msts(converted.O_TIME+" UTC+8"));
            break;
        }
        var existingHistoryIndex=last_history_data_array.findIndex((history)=>history.id===converted.id);
        if(existingHistoryIndex!==-1){
            last_history_data_array[existingHistoryIndex]=converted;
        } else {
            last_history_data_array.push(converted);
        }
    }
    last_history_data_array.sort((a,b)=>fmt_to_msts(b.O_TIME)-fmt_to_msts(a.O_TIME));
    if(last_history_data_array.length>10){
        last_history_data_array=last_history_data_array.slice(0,10);
    }
    return {shuju:last_history_data_array};
}

function history_onfail(num_errorcode){logger.error("history_onfail: "+num_errorcode);}

//根据URL判断该URL返回的是否为地震历史数据
function is_history_data(url){return url.startsWith("wss://api.beecld.com/ws/all");}

function history_onreport(str_data){
    var data=JSON.parse(str_data);
    if(data.ttsSource==="jma"){
        var jmaLoc=data.LOCATION_C.substr(data.LOCATION_C.indexOf("]")+1);
        var shindo=jmaLoc.substr(4,jmaLoc.indexOf("]")-4);
        shindo=shindo.replace("+","強");
        shindo=shindo.replace("-","弱");
        var auto_flag=data.AUTO_FLAG;
        if(auto_flag==="(震度速報)"){
            tts.play("ja",auto_flag+"最大震度"+shindo+"の地震がありました。");
            return;
        }else if(auto_flag==="(震源情報)"){
            tts.play("ja",auto_flag+"震源は"+data.LOCATION_C.substr(data.LOCATION_C.indexOf("]</b> ")+6)+"です。マグニチュード"+data.M+"、深さは"+data.EPI_DEPTH+"キロメートルです。");
            return;
        }else if(auto_flag==="M"){
            auto_flag="(地震情報)";
        }else if(auto_flag==="(遠地)"){
            auto_flag="(遠地地震情報)";
        }
        var loc=data.LOCATION_C.substr(data.LOCATION_C.indexOf("]</b> ")+6);
        tts.play("ja",auto_flag+data.O_TIME+"，"+loc+"で、"+(auto_flag==="(地震情報)"?"最大震度"+shindo+"の":"")+"地震がありました。マグニチュード"+data.M+"、深さは"+data.EPI_DEPTH+"キロメートルです。");
    }else{
        tts.play("zh",data.ttsSource.toUpperCase()+" "+data.ttsVerb+"："+
        data.O_TIME+"，"+data.ttsLocation+"发生"+voice_cn_ordinal(data.M)+"级地震，震源深度"+voice_cn_quantity(data.EPI_DEPTH)+"公里。");
    }
}


//=========测站数据获取函数=============

function station_count(){return 0;}
function station_url(){return [""];}
function station_method(){return ["websocket"];}
function station_header(){return [{/*"Accept":"application/json"*/},{}];}
function station_postdata(){return ["",""];}
function station_onsuccess(num_index,str_response){return {};}
function station_onfail(num_errorcode){logger.error("station_onfail: "+num_errorcode);}
function is_station_data(url){return url==="";}


//=========用户数据=============

function setUserData(data){
    var pairs=data.split(" ");
    for(var p of pairs){
        var eqPos=p.indexOf("=");
        if(eqPos!==-1){
            var key=p.substr(0,eqPos);
            var value=p.substr(eqPos+1);
            if(key==="WHEWSToken"){
                whewsToken=value.split(",")[0];
            }
        }
    }
}


//=========辅助函数=============

//将毫秒数时间戳转为YYYY-MM-DD HH:MM:SS
function msts_to_fmt(msts){
    //转换为本地时区时间
    var dt=new Date(msts);
    var year=dt.getFullYear();
    var month=dt.getMonth()+1;
    var day=dt.getDate();
    var hour=dt.getHours();
    var minute=dt.getMinutes();
    var second=dt.getSeconds();
    return year+"-"+(month<10?"0":"")+month+"-"+(day<10?"0":"")+day+" "+(hour<10?"0":"")+hour+":"+(minute<10?"0":"")+minute+":"+(second<10?"0":"")+second;
}

//将YYYY-MM-DD HH:MM:SS转为毫秒数时间戳
function fmt_to_msts(fmt){
    return new Date(fmt).getTime();
}

function voice_cn_ordinal(num){
    if(num==2){
        return "二";
    }
    return num;
}

function voice_cn_quantity(num){
    if(num==2){
        return "两";
    }
    return num;
}

function shindo_str(num){
    if("012347".indexOf(num)===-1){
        return num;
    }
    return String.fromCharCode(0xFF10+parseInt(num));
}
