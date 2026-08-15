//===========预警获取函数==============

function eew_url(){return "";}
function eew_method(){return "get";}
function eew_header(){return {/*"Accept":"application/json"*/};}
function eew_postdata(){return "";}
function eew_onsuccess(str_response){return {};}
function eew_onfail(num_errorcode){logger.error("eew_onfail: "+num_errorcode);}
function is_eew_data(url){return url==="";}


//=========地震历史数据获取函数=============

function history_url(){return "https://ws.mangxufurry.cc.cd/agency/all/json";}
function history_method(){return "get";}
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
function history_onsuccess(str_response){
    var original=JSON.parse(str_response).earthquakes;
    var shuju_array=[];
    for(var i=0;i<original.length;i++){
        var item=original[i];
        if(item.ceic_raw){
            shuju_array.push({
                id:item.ceic_raw.eqid,
                O_TIME:msts_to_fmt(item.ceic_raw.time),
                EPI_LAT:item.ceic_raw.latitude.toString(),
                EPI_LON:item.ceic_raw.longitude.toString(),
                EPI_DEPTH:item.ceic_raw.depth/1000,
                AUTO_FLAG:(item.ceic_raw.eq_type==="A")?"(自动测定)":"M",
                EQ_TYPE:"M",
                M:item.ceic_raw.mag.toString(),
                LOCATION_C:"[CEIC]"+item.location,
                ttsLocation:item.location,
                ttsSource:"中国地震台网",
                ttsVerb:(item.ceic_raw.eq_type==="A"?"自动测定":"正式测定")
            });
        }else if(item.agency==="CWA (台湾中央气象署) 地震情报"){//CWA
            shuju_array.push({
                id:item.id,
                O_TIME:msts_to_fmt(fmt_to_msts(item.time_utc)),
                EPI_LAT:item.latitude.toString(),
                EPI_LON:item.longitude.toString(),
                EPI_DEPTH:item.depth_km,
                AUTO_FLAG:"M",
                EQ_TYPE:"M",
                M:item.magnitude.toString(),
                LOCATION_C:"[CWA]"+item.location,
                ttsLocation:item.location,
                ttsSource:"CWA",
                ttsVerb:"地震信息"
            });
        }else if(item.p2p_raw){//JMA
            shuju_array.push({
                id:item.p2p_raw.id,
                O_TIME:item.p2p_raw.time,
                EPI_LAT:item.latitude.toString(),
                EPI_LON:item.longitude.toString(),
                EPI_DEPTH:item.depth_km,
                AUTO_FLAG:"M",
                EQ_TYPE:"M",
                M:item.magnitude.toString(),
                LOCATION_C:"[JMA]"+item.location,
                ttsLocation:item.location,
                ttsSource:"日本气象厅",
                ttsVerb:"地震信息"
            });
        }else if(item.agency==="HKO (香港天文台) 地震情报"){//HKO
            shuju_array.push({
                id:item.id,
                O_TIME:msts_to_fmt(fmt_to_msts(item.time_utc)),
                EPI_LAT:item.latitude.toString(),
                EPI_LON:item.longitude.toString(),
                EPI_DEPTH:item.depth_km,
                AUTO_FLAG:"M",
                EQ_TYPE:"M",
                M:item.magnitude.toString(),
                LOCATION_C:"[HKO]"+item.location,
                ttsLocation:item.location,
                ttsSource:"香港天文台",
                ttsVerb:"地震信息"
            });
        }
    }
    return {shuju:shuju_array};
}

function history_onfail(num_errorcode){logger.error("history_onfail: "+num_errorcode);}

//根据URL判断该URL返回的是否为地震历史数据
function is_history_data(url){return url==="https://ws.mangxufurry.cc.cd/agency/all/json";}

function history_onreport(str_data){
    var data=JSON.parse(str_data);
    tts.play("zh",data.ttsSource.toUpperCase()+" "+data.ttsVerb+"："+
    data.O_TIME+"，"+data.ttsLocation+"发生"+voice_cn_ordinal(data.M)+"级地震，震源深度"+voice_cn_quantity(data.EPI_DEPTH)+"公里。");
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
