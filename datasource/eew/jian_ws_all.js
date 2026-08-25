//===========预警获取函数==============

//指定一个URL，若不想使用脚本的预警或地震历史功能请将相应的URL指定为空字符串，即""
function eew_url(){return "wss://api.sismotide.top/all";}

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
function upsert_eew(converted){
    var existingIndex=last_eew_data_array.findIndex((eew)=>eew.eventId===converted.eventId&&eew.source===converted.source);
    if(existingIndex!==-1){
        last_eew_data_array[existingIndex]=converted;
    }else{
        last_eew_data_array.push(converted);
    }
}
function normalize_lat_lon(lat,lon){
    //上游偶发把经纬度对调；纬度合法范围 [-90,90]
    if(Math.abs(lat)>90&&Math.abs(lon)<=90){
        return {latitude:lon,longitude:lat};
    }
    return {latitude:lat,longitude:lon};
}
function convert_cwa_eew(original){
    var ll=normalize_lat_lon(original.latitude,original.longitude);
    return {
        eventId:String(original.id),
        updates:original.number,
        latitude:ll.latitude,
        longitude:ll.longitude,
        depth:original.depth,
        epicenter:"[CWA]"+original.placeName,
        startAt:original.originTime,//注意时区问题（毫秒时间戳，北京时间）
        magnitude:original.magnitude,
        ttsepicenter:original.placeName,
        source:"cwa-eew"
    };
}
function convert_jma_eew(original){
    //格式：id / originTime(JST ISO8601) / serial / intensity / isWarn / isFinal / isCancel / isTraining / isPLUM
    if(original.isTraining){
        return null;
    }
    var ll=normalize_lat_lon(original.latitude,original.longitude);
    var ity=(original.intensity!==undefined&&original.intensity!==null&&original.intensity!=="")?String(original.intensity):"?";
    var epicenter=original.placeName;
    if(original.isWarn||original.infoTypeName==="警報"){
        epicenter="<font color=\"red\">"+epicenter+"</font>";
    }
    if(original.isFinal){
        epicenter+="(最終報)";
    }
    if(original.isCancel){
        epicenter+="(取消)";
    }
    if(original.isPLUM){
        epicenter+="(PLUM)";
    }
    return {
        eventId:String(original.id),
        updates:original.serial,
        latitude:ll.latitude,
        longitude:ll.longitude,
        depth:original.depth,
        epicenter:"[JMA]<b>["+shindo_str(ity)+"]</b> "+epicenter,
        startAt:new Date(original.originTime).getTime(),//注意时区问题（JST ISO8601）
        magnitude:original.magnitude,
        ttsepicenter:original.placeName,
        source:"jma-eew",
        ity:ity
    };
}
function handle_payload(source,payload){
    if(!payload||payload.Data===undefined){
        return;
    }
    var converted=null;
    if(source==="cwa-eew"){
        converted=convert_cwa_eew(payload.Data);
    }else if(source==="jma-eew"){
        converted=convert_jma_eew(payload.Data);
    }
    if(converted){
        upsert_eew(converted);
    }
}
function eew_onsuccess(str_response){
    var json=JSON.parse(str_response);
    if(json.type==="heartbeat"||json.type==="pong"){
        return {data:last_eew_data_array};
    }
    if(json.type==="all"){
        handle_payload("cwa-eew",json["source：cwa-eew"]||json["source:cwa-eew"]);
        handle_payload("jma-eew",json["source：jma-eew"]||json["source:jma-eew"]);
    }else if(json.type==="cwa-eew"||json.type==="jma-eew"){
        handle_payload(json.type,json);
    }else{
        return {data:last_eew_data_array};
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
function is_eew_data(url){return url==="wss://api.sismotide.top/all";}

var last_report_data_dict={};
function eew_onreport(str_data){
    var data=JSON.parse(str_data);
    var last_report_data=last_report_data_dict[data.source];
    if(data.source==="jma-eew"){
        var ity=data.ity;
        if(ity===undefined||ity===null||ity===""){
            var marker=data.epicenter.indexOf("<b>[");
            if(marker!==-1){
                var start=marker+4;
                var end=data.epicenter.indexOf("]",start);
                if(end>start){
                    ity=data.epicenter.substring(start,end);
                }
            }
        }
        if(last_report_data===null||last_report_data===undefined||//首次报
            last_report_data.eventId!==data.eventId||// 事件ID不同报
            Math.abs(last_report_data.startAt-data.startAt)>10000|| // 发震时间差超过10秒报
            last_report_data.ttsepicenter!==data.ttsepicenter||// 震中不同报
            last_report_data.ity!==ity){// 震度不同报
            tts.play("ja",data.ttsepicenter+"で地震、推定最大震度"+ity+"。");
        }
        data.ity=ity; // 保存震度信息以便下次比较
    }else{
        if(last_report_data===null||last_report_data===undefined||//首次报
            last_report_data.eventId!==data.eventId||// 事件ID不同报
            Math.abs(last_report_data.startAt-data.startAt)>10000|| // 发震时间差超过10秒报
            last_report_data.ttsepicenter!==data.ttsepicenter){// 震中不同报
            tts.play("zh",data.ttsepicenter+"發生"+voice_cn_ordinal(data.magnitude)+"級地震，深度"+voice_cn_quantity(data.depth)+"公里。");
        }
    }
    last_report_data_dict[data.source]=data;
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

function voice_cn_ordinal(num){
    if(num==2){
        return "二";
    }
    return num;
}

function voice_cn_quantity(num){
    if(num==2){
        return "兩";
    }
    return num;
}
