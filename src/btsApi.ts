import axios, { AxiosResponse } from "axios";
import crypto from "crypto";

export class btsApi {
  UserAgent: string;
  ebm_gateway: string;
  ebm_publicKey: string;
  constructor(config: Iconfig = {}) {
    this.UserAgent =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
    if (config.UserAgent) this.UserAgent = config.UserAgent;

    this.ebm_gateway = "https://www.ebm.co.th/mobapi-routemap/api";
    this.ebm_publicKey = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA8zsT7DJXT2PGXFYp56Wy
wZiROQMLii+oyko8rGrW3+TlSq7VuuJfsBffMoypk/MTkBC3zCww3/1Sgt2LTF1q
xNExEXeKekS/JzyfKQ2f8YNAfdw60PMX6STQt7RQQwvM/MHMOIFp5hQnl8TQoc2w
z3G4o5jrXMFDMALbN3l2iAQCWUEFY9YJJFYIHrnQds62P6iIoCujMgC0hTbafnjw
32tTIh8j1+rJ8pTz3PzAqnVhThTISHIGAXsmn8FyAcO6ebBiKkQKQ+BNRVJbZTS/
Xud2jDkJg+22IHgOZyuQ85VNSnvBWm6PM0LXL1GiMHdBbqqUryyUImkSmB7q6YKC
gQIDAQAB
-----END PUBLIC KEY-----`;
  }

  public sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  public getHeaders() {
    return {
      Host: "www.ebm.co.th",
      origin: "https://www.bts.co.th",
      referer: "https://www.bts.co.th/",
      "Content-Type": "application/json; charset=UTF-8",
      Accept: "*/*",
    };
  }

  public async getTrainTimeArrival(StationKey: string, Platform?: string) {
    console.log(StationKey, Platform);

    let reqData = {
      StationKey: StationKey,
      Platform: Platform || undefined,
    };

    console.log("reqData", JSON.stringify(reqData));

    const { authKey, bodyBase64 } = await this.encryptApiBody(
      this.ebm_publicKey,
      reqData
    );
    console.log("authKey", authKey);
    console.log("bodyBase64", bodyBase64);
    let r: IEBMResponse = await axios({
      method: "post",
      url: `${this.ebm_gateway}/TTA/TrainTimeArrival${Platform ? `_RouteMap` : ""}`,
      data: JSON.stringify({
        data: bodyBase64,
        lang: "th",
      }),
      headers: { ...this.getHeaders(), Authkey: authKey },
    }).catch(function (error) {
      return error.response;
    });
    return r.data;
  }

  private async encryptApiBody(
    publicPem: string,
    data: any
  ): Promise<{ authKey: string; bodyBase64: string }> {
    const text = JSON.stringify(data);

    const aesKey = crypto.randomBytes(32);
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv("aes-256-gcm", aesKey, iv);
    const ciphertext = Buffer.concat([
      cipher.update(Buffer.from(text, "utf8")),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    const combined = Buffer.concat([iv, ciphertext, authTag]);
    const bodyBase64 = combined.toString("base64");

    const keyIvJson = {
      key: aesKey.toString("base64"),
      iv: iv.toString("base64"),
    };

    const encrypted = crypto.publicEncrypt(
      { key: publicPem, padding: crypto.constants.RSA_PKCS1_PADDING },
      Buffer.from(JSON.stringify(keyIvJson), "utf8")
    );
    const authKey = encrypted.toString("base64");

    return { authKey, bodyBase64 };
  }
}

interface Iconfig {
  UserAgent?: string;
}

interface IEBMResponse extends AxiosResponse {
  data: {
    ErrCode: number;
    IsSuccess: boolean;
    ErrMessage: string;
    data: {
      StationName_TH: string;
      StationName_EN: string;
      StationKey: string;
      LineColor: string;
      time: string;
      platform_list: IPlatformList[] | [];
    };
  };
}

interface IPlatformList {
  platform: string;
  LineColor: string;
  LineId: number;
  DestinationStation: string;
  DestinationStation_key: string;
  train_list: ITrainList[];
}

interface ITrainList {
  trainNo: string;
  station: string;
  station_key: string;
  time_come: string;
  time_come_num: number;
  time_come_double: number;
  status: string;
}
