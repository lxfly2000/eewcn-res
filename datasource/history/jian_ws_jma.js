//===========预警获取函数==============

function eew_url(){return "";}
function eew_method(){return "get";}
function eew_header(){return {/*"Accept":"application/json"*/};}
function eew_postdata(){return "";}
function eew_onsuccess(str_response){return {};}
function eew_onfail(num_errorcode){logger.error("eew_onfail: "+num_errorcode);}
function is_eew_data(url){return url==="";}


//=========地震历史数据获取函数=============

function history_url(){return "wss://api.sismotide.top/jma";}
function history_method(){return "websocket";}
function history_header(){return {/*"Accept":"application/json"*/};}
function history_postdata(){return "jmalist";}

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
var last_history=null;
function history_onsuccess(str_response){
    var original=JSON.parse(str_response);
    if(original.type==="jmalist_response"){
        var shuju_array=[];
        for(var i=0;i<original.Data.length;i++){
            var item=original.Data[i];
            var autoFlag="M";
            if(item.infoType==="取消"){
                autoFlag="(取消)";
            }else if(item.infoType==="訂正"){
                autoFlag="(訂正)";
            }else if(item.isDistant||(item.infoTypeName&&String(item.infoTypeName).indexOf("远地")!==-1)){
                autoFlag="(遠地)";
            }
            shuju_array.push({
                id:item.id,
                O_TIME:msts_to_fmt(new Date(item.originTime).getTime()),
                EPI_LAT:item.latitude.toString(),
                EPI_LON:item.longitude.toString(),
                EPI_DEPTH:item.depth,
                AUTO_FLAG:autoFlag,
                EQ_TYPE:"M",
                M:item.magnitude.toString(),
                LOCATION_C:(item.intensity?"<b>["+shindo_str(item.intensity)+"]</b> ":"")+item.placeName,
                ttsLocation:item.placeName
            });
        }
        last_history={shuju:shuju_array};
    }else if(original.type==="jma"){
        var item=original.Data;
        var shuju_array=(last_history&&last_history.shuju)?last_history.shuju.slice():[];
        var autoFlag="M";
        if(item.infoType==="取消"){
            autoFlag="(取消)";
        }else if(item.infoType==="訂正"){
            autoFlag="(訂正)";
        }else if(item.isDistant||(item.infoTypeName&&String(item.infoTypeName).indexOf("远地")!==-1)){
            autoFlag="(遠地)";
        }
        var converted={
            id:item.id,
            O_TIME:msts_to_fmt(new Date(item.originTime).getTime()),
            EPI_LAT:item.latitude.toString(),
            EPI_LON:item.longitude.toString(),
            EPI_DEPTH:item.depth,
            AUTO_FLAG:autoFlag,
            EQ_TYPE:"M",
            M:item.magnitude.toString(),
            LOCATION_C:(item.intensity?"<b>["+shindo_str(item.intensity)+"]</b> ":"")+item.placeName,
            ttsLocation:item.placeName
        };
        var existingIndex=shuju_array.findIndex((h)=>h.id===converted.id);
        if(existingIndex!==-1){
            shuju_array[existingIndex]=converted;
        }else{
            shuju_array.unshift(converted);
        }
        last_history={shuju:shuju_array};
    }
    return last_history;
}

function history_onfail(num_errorcode){logger.error("history_onfail: "+num_errorcode);}

//根据URL判断该URL返回的是否为地震历史数据
function is_history_data(url){return url==="wss://api.sismotide.top/jma";}

function history_onreport(str_data){
    var data=JSON.parse(str_data);
    var shindo="";
    if(data.LOCATION_C.indexOf("<b>[")===0){
        shindo=data.LOCATION_C.substr(4,data.LOCATION_C.indexOf("]")-4);
        shindo=shindo.replace("+","強").replace("-","弱");
    }
    var auto_flag=data.AUTO_FLAG;
    if(auto_flag==="M"){
        auto_flag="(地震情報)";
    }else if(auto_flag==="(遠地)"){
        auto_flag="(遠地地震情報)";
    }
    var loc=data.ttsLocation||data.LOCATION_C;
    tts.play("ja",auto_flag+data.O_TIME+"，"+loc+"で、"+(shindo&&auto_flag==="(地震情報)"?"最大震度"+shindo+"の":"")+"地震がありました。マグニチュード"+data.M+"、深さは"+data.EPI_DEPTH+"キロメートルです。");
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

function shindo_str(num){
    if("012347".indexOf(String(num))===-1){
        return num;
    }
    return String.fromCharCode(0xFF10+parseInt(num));
}
