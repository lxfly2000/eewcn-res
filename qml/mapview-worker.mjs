WorkerScript.onMessage = function(message){
    if(message.type==="flowRepaint")
        onFlowRepaint(message.niedFlowCanvas,
                      message.yahooStationRealtimeData,
                      message.stationIndexSortByLatitude,
                      message.detailedYahooStationData,
                      message.yahooStationRealtimeDataMaxLength);
}

function sendMainThreadMessage(obj){
    WorkerScript.sendMessage(obj);
}

function onFlowRepaint(niedFlowCanvas,yahooStationRealtimeData,stationIndexSortByLatitude,detailedYahooStationData,yahooStationRealtimeDataMaxLength){
    niedFlowCanvas.requestPaint();
    var ctx=niedFlowCanvas.getContext("2d");
    var width=niedFlowCanvas.width,height=niedFlowCanvas.height;
    ctx.clearRect(0,0,width,height);
    for(var yahooInt=0;yahooInt<=20;yahooInt++){
        ctx.fillStyle=getYahooStationColor(yahooInt);
        for(var iStation=0;iStation<yahooStationRealtimeData.length;iStation++){
            var stationData=yahooStationRealtimeData[stationIndexSortByLatitude[iStation]];
            for(var t=0;t<stationData.length;t++){
                if(yahooInt===stationData[t]){
                    var stationCfg=detailedYahooStationData.items[iStation];
                    var lat=stationCfg.lat;
                    ctx.fillRect(width-width*(stationData.length-t)/yahooStationRealtimeDataMaxLength,
                                 height-height*iStation/yahooStationRealtimeData.length,
                                 Math.max(1,width/yahooStationRealtimeDataMaxLength),
                                 Math.max(1,height/yahooStationRealtimeData.length));
                }
            }
        }
    }
}
