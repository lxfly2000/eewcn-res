//===========预警获取函数==============

//指定一个URL，若不想使用脚本的预警或地震历史功能请将相应的URL指定为空字符串，即""
function eew_url(){return "https://ws.mangxufurry.cc.cd/agency/all/json";}

//指定请求方式，"get"或"post"等，还可指定为"websocket"使用WebSocket连接（此时URL应为ws或wss协议）
function eew_method(){return "get";}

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
function eew_onsuccess(str_response){
    var original=JSON.parse(str_response).earthquakes;
    var data_dict={};
    for(var i=0;i<original.length;i++){
        if(original[i].cea_data){
            var converted={
                eventId:original[i].cea_data.id,
                updates:original[i].cea_data.updates,
                latitude:original[i].cea_data.latitude,
                longitude:original[i].cea_data.longitude,
                depth:original[i].cea_data.depth,
                epicenter:(original[i].cea_data.province?"["+original[i].cea_data.province+"]":"")+original[i].cea_data.placeName,
                startAt:fmt_to_msts(original[i].cea_data.shockTime+" UTC+8"),//注意时区问题
                magnitude:original[i].cea_data.magnitude,
                ttsepicenter:original[i].cea_data.epicenter
            };
        }else if(original[i].cwa_eew_raw){
            var converted={
                eventId:original[i].cwa_eew_raw.payload.identifier,
                updates:original[i].cwa_eew_raw.payload.number,
                latitude:original[i].cwa_eew_raw.payload.epicenterLat,
                longitude:original[i].cwa_eew_raw.payload.epicenterLon,
                depth:original[i].cwa_eew_raw.payload.depth,
                epicenter:original[i].location,
                startAt:original[i].cwa_eew_raw.payload.originTime,
                magnitude:original[i].cwa_eew_raw.payload.magnitude,
                ttsepicenter:original[i].location
            };
        }else if(original[i].eew_raw){
            var converted={
                eventId:original[i].eew_raw.EventID,
                updates:original[i].eew_raw.Serial,
                latitude:original[i].latitude,
                longitude:original[i].longitude,
                depth:original[i].depth_km,
                epicenter:original[i].location,
                startAt:fmt_to_msts(original[i].eew_raw.OriginDateTime),//注意时区问题
                magnitude:original[i].magnitude,
                ttsepicenter:original[i].location
            };
            if(original[i].eew_raw.Title.indexOf("警報")!==-1){
                converted.epicenter="<font color=\"red\">"+converted.epicenter+"</font>";
            }
            if(original[i].eew_raw.Flag.is_final){
                converted.epicenter+="(最終報)";
            }
            if(original[i].eew_raw.Flag.is_cancel){
                converted.epicenter+="(取消)";
            }
            converted.epicenter="<b>["+shindo_str(original[i].eew_raw.Intensity)+"]</b> "+converted.epicenter;
        }else continue;
        if(!data_dict[converted.eventId] || data_dict[converted.eventId].updates<converted.updates){
            data_dict[converted.eventId] = converted;
        }
    }
    return {data:Object.values(data_dict).sort((a,b)=>b.startAt-a.startAt)};
}

//失败时的调用，参数为一个数值型的错误码
function eew_onfail(num_errorcode){logger.error("eew_onfail: "+num_errorcode);}

//根据URL判断该URL返回的是否为EEW数据，使用WebSocket时此函数不会被调用
function is_eew_data(url){return url==="https://ws.mangxufurry.cc.cd/agency/all/json";}

var last_report_data=null;
function eew_onreport(str_data){
    var data=JSON.parse(str_data);
    if(last_report_data===null||//首次报
        last_report_data.eventId!==data.eventId||// 事件ID不同报
        Math.abs(last_report_data.startAt-data.startAt)>10000|| // 发震时间差超过10秒报
        last_report_data.ttsepicenter!==data.ttsepicenter||// 震中不同报
        last_report_data.magnitude<data.magnitude||// 震级增大报
        last_report_data.depth>data.depth){// 震源深度变浅报
        tts.play("zh",data.ttsepicenter+"发生"+voice_cn_ordinal(data.magnitude)+"级地震，深度"+voice_cn_quantity(data.depth)+"公里。");
    }
    last_report_data=data;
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
        return "两";
    }
    return num;
}
