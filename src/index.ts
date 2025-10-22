import { btsApi } from "./btsApi"
import fs from "fs";

(async () => {
    let btsSession  = new btsApi()

    let data = await btsSession.getTrainTimeArrival("N23");
    console.log("btsStation", JSON.stringify(data, null, 2));
    
    
})();