//参考：https://api.beecld.com/

var whewsToken="";

//===========预警获取函数==============

//指定一个URL，若不想使用脚本的预警或地震历史功能请将相应的URL指定为空字符串，即""
function eew_url(){return "wss://api.2v8.cn/ws/all?token="+whewsToken;}

//指定请求方式，"get"或"post"等，还可指定为"websocket"使用WebSocket连接（此时URL应为ws或wss协议）
function eew_method(){return "websocket";}

//指定HTTP请求头，以JSON形式返回，使用WebSocket时此函数不会被调用
function eew_header(){return {/*"Accept":"application/json"*/};}

//请求方式为POST时提交的数据，或WebSocket连接成功后要发送的数据，字符串形式，空字符串表示不发送
function eew_postdata(){return "";}

//成功返回数据时请将响应内容转换为指定的JSON形式
//格式如下：
//  {data:[{eventId:字符串型事件ID,
//          updates:数值型第几报,
//          latitude:数值型震中纬度,
//          longitude:数值型震中经度,
//          depth:数值型震源深度（公里）,
//          epicenter:"字符串型震源地名称",
//          startAt:数值型发震时间戳（毫秒）,
//          magnitude:数值型震级},
//         {...},{...},{...},...
//        ]}
var last_eew_data_array=[];
function eew_onsuccess(str_response){
    var jsonArray=JSON.parse(str_response);
    if(!jsonArray.length){
        jsonArray=[jsonArray];
    }
    for(var json of jsonArray){
        if(json.Data===undefined){
            logger.info(str_response);
            continue;
        }
        if(!["jma_eew","cwa_eew","cea","cea-pr"].find(e=>json.source===e)){
            continue;
        }
        var original=json.Data;
        var converted={
            eventId:original.id,
            updates:original.updates,
            latitude:original.latitude,
            longitude:original.longitude,
            depth:original.depth,
            epicenter:"["+json.source.replace(/_eew|cea-/g,"").toUpperCase()+"]"+(json.source.indexOf("_eew")!==-1?"<b>["+shindo_str(original.epiIntensity)+"]</b> ":"")+original.placeName,
            //startAt:fmt_to_msts(original.shockTime+" UTC+8"),//注意时区问题
            magnitude:original.magnitude,
            ttsepicenter:original.placeName,
            ttsSource:json.source
        };
        switch(json.source){
        case "jma_eew":
            converted.startAt=fmt_to_msts(original.shockTime+" UTC+9");
            if(original.infoTypeName==="警報"){
                converted.epicenter="<font color=\"red\">"+converted.epicenter+"</font>";
            }
            if(original.final){
                converted.epicenter+="(最終報)";
            }
            if(original.cancel){
                converted.epicenter+="(取消)";
            }
            break;
        case "cwa_eew":
            converted.startAt=fmt_to_msts(original.shockTime+" UTC+8");
            if(original.final){
                converted.epicenter+="(最終報)";
            }
            if(original.cancel){
                converted.epicenter+="(取消)";
            }
            break;
        case "cea-pr":
            converted.startAt=fmt_to_msts(original.shockTime+" UTC+8");
            converted.epicenter="["+original.province+"]"+original.placeName;
            break;
        default:
            converted.startAt=fmt_to_msts(original.shockTime+" UTC+8");
            break;
        }
        var existingEEWIndex=last_eew_data_array.findIndex((eew)=>eew.eventId===converted.eventId);
        if(existingEEWIndex!==-1){
            last_eew_data_array[existingEEWIndex]=converted;
        } else {
            last_eew_data_array.push(converted);
        }
    }
    last_eew_data_array.sort((a,b)=>b.startAt-a.startAt);
    if(last_eew_data_array.length>10){
        last_eew_data_array=last_eew_data_array.slice(0,10);
    }
    return {data:last_eew_data_array};
}

//失败时的调用，参数为一个数值型的错误码
function eew_onfail(num_errorcode){logger.error("eew_onfail: "+num_errorcode);}

//根据URL判断该URL返回的是否为EEW数据，使用WebSocket时此函数不会被调用
function is_eew_data(url){return url.startsWith("wss://api.2v8.cn/ws/all");}

var last_report_data_dict={};
function eew_onreport(str_data){
    var data=JSON.parse(str_data);
    var last_report_data=last_report_data_dict[data.ttsSource];
    if(data.ttsSource==="jma_eew"){
        var jmaLoc=data.epicenter.substr(data.epicenter.indexOf("]")+1);
        var ity=jmaLoc.substr(4,jmaLoc.indexOf("]")-4);
        if(last_report_data===null||//首次报
            last_report_data.eventId!==data.eventId||// 事件ID不同报
            Math.abs(last_report_data.startAt-data.startAt)>10000|| // 发震时间差超过10秒报
            last_report_data.ttsepicenter!==data.ttsepicenter||// 震中不同报
            last_report_data.ity!==ity){// 震度不同报
            tts.play("ja",data.ttsepicenter+"で地震、推定最大震度"+ity+"。");
        }
        data.ity=ity; // 保存震度信息以便下次比较
    }else{
        if(last_report_data===null||//首次报
            last_report_data.eventId!==data.eventId||// 事件ID不同报
            Math.abs(last_report_data.startAt-data.startAt)>10000|| // 发震时间差超过10秒报
            last_report_data.epicenter!==data.epicenter||// 震中不同报
            last_report_data.magnitude<data.magnitude||// 震级增大报
            last_report_data.depth>data.depth){// 震源深度变浅报
            tts.play("zh",data.epicenter+"发生"+voice_cn_ordinal(data.magnitude)+"级地震，深度"+voice_cn_quantity(data.depth)+"公里。");
        }
    }
    last_report_data_dict[data.ttsSource]=data;
}


//=========地震历史数据获取函数=============

function history_url(){return "";}
function history_method(){return "get";}
function history_header(){return {/*"Accept":"application/json"*/};}
function history_postdata(){return "";}
function history_onsuccess(str_response){return {};}
function history_onfail(num_errorcode){logger.error("history_onfail: "+num_errorcode);}
function is_history_data(url){return url==="";}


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

function shindo_str(num){
    if("012347".indexOf(num)===-1){
        return num;
    }
    return String.fromCharCode(0xFF10+parseInt(num));
}
