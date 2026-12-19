// icon-color: green; icon-glyph: battery-half;

/**
 * This widget has been developed by Niklas Vieth.
 * Installation and configuration details can be found at https://github.com/niklasvieth/polestar-ios-medium-widget
 */

// Mandatory Config
const POLESTAR_EMAIL = "EMAIL";
const POLESTAR_PASSWORD = "PASSWORD";
// Optional (only necessary if more than one car linked to account)
let VIN;
// let VIN = "VIN";
let VEHICLE_NAME;
// let VEHICLE_NAME = "Polestar Custom Name";

// Additional optional configuration
const IMAGE_ANGLE = 0; // Possible values 0,1,2,3,4,5
const RANGE_IN_MILES = false; // true
const LAST_SEEN_RELATIVE_DATE = false; // true
const MIN_SOC_GREEN = 60;
const MIN_SOC_ORANGE = 30;

const DARK_MODE = Device.isUsingDarkAppearance(); // or set manually to (true or false)
const DARK_BG_COLOR = "000000";
const LIGHT_BG_COLOR = "FFFFFF";

// API config
const POLESTAR_BASE_URL = "https://pc-api.polestar.com/eu-north-1";
const POLESTAR_API_URL_V2 = `${POLESTAR_BASE_URL}/mystar-v2`;
const POLESTAR_API_PUBLIC_URL = `${POLESTAR_BASE_URL}/mystar-public`;
const PUBLIC_API_KEY = "da2-js63uvc7c5hwpdudt657d5lyou";
const POLESTAR_REDIRECT_URI = "https://www.polestar.com/sign-in-callback";
const POLESTAR_ICON = "https://www.polestar.com/w3-assets/coast-228x228.png";
const CLIENT_ID = "l3oopkc_10";
const CODE_VERIFIER = "polestar-ios-widgets-are-enabled-by-scriptable";
const CODE_CHALLENGE = "adYJTSAVqq6CWBJn7yNdGKwcsmJb8eBewG8WpxnUzaE";

// Check that params are set
if (POLESTAR_EMAIL === "EMAIL") {
  throw new Error("POLESTAR_EMAIL is not configured");
}
if (POLESTAR_PASSWORD === "PASSWORD") {
  throw new Error("POLESTAR_PASSWORD is not configured");
}
if (VIN === "VIN") {
  throw new Error("VIN is not configured");
}

// Create Widget
const accessToken = await getAccessToken();
const vehicleData = await getVehicles(accessToken);
const telematicData = await getTelematics(accessToken);
const batteryData = telematicData.carTelematicsV2.battery[0];
const odometerData = telematicData.carTelematicsV2.odometer[0];

// You can run the script in the app to preview the widget or you can go to the Home Screen, add a new Scriptable widget and configure the widget to run this script.
// You can also try creating a shortcut that runs this script. Running the shortcut will show widget.
const widget = await createPolestarWidget(
  batteryData,
  odometerData,
  vehicleData
);
if (config.runsInWidget) {
  // The script runs inside a widget, so we pass our instance of ListWidget to be shown inside the widget on the Home Screen.
  Script.setWidget(widget);
} else {
  // The script runs inside the app, so we preview the widget.
  widget.presentMedium();
}

// Calling Script.complete() signals to Scriptable that the script have finished running.
// This can speed up the execution, in particular when running the script from Shortcuts or using Siri.
Script.complete();

// Create polestar widget
async function createPolestarWidget(batteryData, odometerData, vehicle) {
  const batteryPercent = parseInt(batteryData.batteryChargeLevelPercentage);
  const isCharging = batteryData.chargingStatusV2 === "CHARGING_STATUS_V2_CHARGING";
  const remainingChargingTime = batteryData.estimatedChargingTimeToFullMinutes;
  const rangeKm = batteryData.estimatedDistanceToEmptyKm;
  const rangeMiles = Math.round(
    batteryData.estimatedDistanceToEmptyKm * 0.621371
  );
  const isConnected = false;

  const carImages = await getCarImages(accessToken, vehicle.modelYear, vehicle.pno34, vehicle.structureWeek);
  let imgUrl = null;
  if (carImages) {
    const images = carImages.transparent ?? carImages.opaque ?? [];
    const imageData = images.find(img => img.angle === IMAGE_ANGLE);
    imgUrl = imageData?.url ?? null;
  }

  const appIcon = await loadImage(POLESTAR_ICON);
  const title = VEHICLE_NAME ?? vehicle.modelName ?? `Polestar (${vehicle.vin.slice(-6)})`;
  const widget = new ListWidget();
  widget.url = "polestar-explore://";
  const mainStack = widget.addStack();
  mainStack.layoutVertically();

  // Add background color
  widget.backgroundColor = DARK_MODE
    ? new Color(DARK_BG_COLOR)
    : new Color(LIGHT_BG_COLOR);

  // Show app icon and title
  mainStack.addSpacer();
  const titleStack = mainStack.addStack();
  const titleElement = titleStack.addText(title);
  titleElement.textColor = DARK_MODE ? Color.white() : Color.black();
  titleElement.textOpacity = 0.7;
  titleElement.font = Font.mediumSystemFont(18);
  titleStack.addSpacer();
  const appIconElement = titleStack.addImage(appIcon);
  appIconElement.imageSize = new Size(30, 30);
  appIconElement.cornerRadius = 4;
  mainStack.addSpacer();

  // Center Stack
  const contentStack = mainStack.addStack();
  if (imgUrl) {
    const carImage = await loadImage(imgUrl);
    const carImageElement = contentStack.addImage(carImage);
    carImageElement.imageSize = new Size(150, 90);
  }
  contentStack.addSpacer();

  // Battery Info
  const batteryInfoStack = contentStack.addStack();
  batteryInfoStack.layoutVertically();
  batteryInfoStack.addSpacer();

  // Range
  const rangeStack = batteryInfoStack.addStack();
  rangeStack.addSpacer();
  const rangeText = RANGE_IN_MILES ? `${rangeMiles} mi` : `${rangeKm} km`;
  const rangeElement = rangeStack.addText(rangeText);
  rangeElement.font = Font.mediumSystemFont(20);
  rangeElement.textColor = DARK_MODE ? Color.white() : Color.black();
  rangeElement.rightAlignText();
  batteryInfoStack.addSpacer();

  // Battery Percent Value
  const batteryPercentStack = batteryInfoStack.addStack();
  batteryPercentStack.addSpacer();
  batteryPercentStack.centerAlignContent();
  const { batteryIcon, batteryIconColor } = getBatteryIcon(
    batteryPercent,
    isConnected,
    isCharging
  );
  const batterySymbolElement = batteryPercentStack.addImage(batteryIcon.image);
  batterySymbolElement.imageSize = new Size(25, 25);
  batterySymbolElement.tintColor = batteryIconColor;
  batteryPercentStack.addSpacer(8);

  const batteryPercentText = batteryPercentStack.addText(`${batteryPercent} %`);
  batteryPercentText.textColor = getBatteryPercentColor(batteryPercent);
  batteryPercentText.font = Font.boldSystemFont(20);

  if (isCharging) {
    const batteryChargingTimeStack = batteryInfoStack.addStack();
    batteryChargingTimeStack.addSpacer();
    const remainingChargeTimeHours = parseInt(remainingChargingTime / 60);
    const remainingChargeTimeMinsRemainder = remainingChargingTime % 60;
    const chargingTimeElement = batteryChargingTimeStack.addText(
      `${remainingChargeTimeHours}h ${remainingChargeTimeMinsRemainder}m`
    );
    chargingTimeElement.font = Font.mediumSystemFont(14);
    chargingTimeElement.textOpacity = 0.9;
    chargingTimeElement.textColor = DARK_MODE ? Color.white() : Color.black();
    chargingTimeElement.rightAlignText();
  }
  batteryInfoStack.addSpacer();

  // Footer
  const footerStack = mainStack.addStack();

  // Add odometer
  const odometerText = RANGE_IN_MILES
    ? `${parseInt(odometerData.odometerMeters / 1609.344).toLocaleString()} mi`
    : `${parseInt(odometerData.odometerMeters / 1000).toLocaleString()} km`;
  const odometerElement = footerStack.addText(odometerText);
  odometerElement.font = Font.mediumSystemFont(10);
  odometerElement.textColor = DARK_MODE ? Color.white() : Color.black();
  odometerElement.textOpacity = 0.5;
  odometerElement.minimumScaleFactor = 0.5;
  odometerElement.leftAlignText();
  footerStack.addSpacer();

  // Add last seen indicator
  const lastSeenDate = new Date(batteryData.timestamp.seconds * 1000);
  const lastSeenText = lastSeenDate.toLocaleString();
  let lastSeenElement;
  if (LAST_SEEN_RELATIVE_DATE) {
    lastSeenElement = footerStack.addDate(lastSeenDate);
    lastSeenElement.applyRelativeStyle();
  } else {
    lastSeenElement = footerStack.addText(lastSeenText);
  }
  lastSeenElement.font = Font.mediumSystemFont(10);
  lastSeenElement.textOpacity = 0.5;
  lastSeenElement.textColor = DARK_MODE ? Color.white() : Color.black();
  lastSeenElement.minimumScaleFactor = 0.5;
  lastSeenElement.rightAlignText();

  mainStack.addSpacer();

  return widget;
}

/**********************
 * Polestar API helpers
 **********************/
async function getAccessToken() {
  const { pathToken, cookie, code } = await getLoginFlowTokens();
  const tokenRequestCode = code || await performLogin(pathToken, cookie);
  const apiCreds = await getApiToken(tokenRequestCode);
  return apiCreds.access_token;
}

async function performLogin(pathToken, cookie) {
  const req = new Request(
    `https://polestarid.eu.polestar.com/as/${pathToken}/resume/as/authorization.ping?client_id=${CLIENT_ID}`
  );
  req.method = "post";
  req.body = getUrlEncodedParams({
    "pf.username": POLESTAR_EMAIL,
    "pf.pass": POLESTAR_PASSWORD,
  });
  req.headers = {
    "Content-Type": "application/x-www-form-urlencoded",
    Cookie: cookie,
  };
  req.onRedirect = (redReq) => {
    return null;
  };
  await req.load();
  const redirectUrl = req.response.headers.Location;
  const codeRegex = /code=([^&]+)/;
  let codeMatch = redirectUrl.match(codeRegex);
  const uidRegex = /uid=([^&]+)/;
  const uidMatch = redirectUrl.match(uidRegex);
  if (!codeMatch || codeMatch.length === 0) {
    console.warn("No code found");
    if (uidMatch && uidMatch.length > 0) {
      const uid = uidMatch[1];
      const reqConfirm = new Request(
        `https://polestarid.eu.polestar.com/as/${pathToken}/resume/as/authorization.ping?client_id=${CLIENT_ID}`
      );
      reqConfirm.method = "post";
      reqConfirm.body = getUrlEncodedParams({
        "pf.submit": true,
        subject: uid,
      });
      reqConfirm.headers = {
        "Content-Type": "application/x-www-form-urlencoded",
        Cookie: cookie,
      };
      reqConfirm.onRedirect = (redReq) => {
        return null;
      };
      await reqConfirm.load();
      const redirectUrl2 = reqConfirm.response.headers.Location;
      const codeRegex = /code=([^&]+)/;
      codeMatch = redirectUrl2.match(codeRegex);
      if (!codeMatch || codeMatch.length === 0) {
        throw new Error("No token found after confirmation");
      }
    } else {
      throw new Error("Not authenticated, please check login email & password");
    }
  }
  const tokenRequestCode = codeMatch[1];
  return tokenRequestCode;
}

async function getLoginFlowTokens() {
  const loginState = UUID.string();
  const params = getUrlEncodedParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: POLESTAR_REDIRECT_URI,
    scope: "openid profile email customer:attributes",
    state: loginState,
    code_challenge: CODE_CHALLENGE,
    code_challenge_method: "S256",
  });
  const id = "https://polestarid.eu.polestar.com";
  const auth = "https://auth.polestar.com";
  const jars = { [id]: new Map(), [auth]: new Map() };
  let url = id + "/as/authorization.oauth2?" + params;
  let submitted = false;
  let post = false;

  for (let step = 0; step < 15; step++) {
    const origin = [id, auth].find(host => url.startsWith(host + "/"));
    if (!origin || /[\\\s]/.test(url)) {
      throw new Error("Unexpected Polestar login destination");
    }
    const jar = jars[origin];
    const cookie = Array.from(jar, ([k, v]) => k + "=" + v).join("; ");
    const req = new Request(url);
    req.onRedirect = () => null;
    req.headers = { Cookie: cookie };
    if (post) {
      req.method = "POST";
      req.headers = { Cookie: cookie, "Content-Type": "application/x-www-form-urlencoded" };
      req.body = getUrlEncodedParams({
        username: POLESTAR_EMAIL, password: POLESTAR_PASSWORD, credentialId: ""
      });
      post = false;
      submitted = true;
    }
    const body = await req.loadString();
    const { headers, statusCode, cookies } = req.response;
    const header = name => headers[Object.keys(headers).find(k => k.toLowerCase() === name)];
    for (const c of cookies || []) jar.set(c.name, c.value);
    if (!cookies || !cookies.length) {
      for (const part of String(header("set-cookie") || "").split(/,(?=\s*[^=;,\s]+=)/)) {
        const pair = part.match(/^\s*([^=;\s]+)=([^;]*)/);
        if (pair) jar.set(pair[1], pair[2]);
      }
    }
    if ([301, 302, 303, 307, 308].includes(statusCode)) {
      const location = header("location") || "";
      if (location.startsWith(POLESTAR_REDIRECT_URI + "?")) {
        const query = location.split("#")[0].split("?")[1];
        const code = query.match(/(?:^|&)code=([^&]+)/);
        const state = query.match(/(?:^|&)state=([^&]*)/);
        if (!code || !state || state[1] !== loginState) {
          throw new Error("Invalid Polestar authorization response");
        }
        return { code: decodeURIComponent(code[1]) };
      }
      url = /^\/(?!\/)/.test(location) ? origin + location : location.replace(/^http:\/\//, "https://");
      continue;
    }
    if (statusCode !== 200) throw new Error("Polestar login HTTP " + statusCode);
    if (origin === auth) {
      if (/Invalid username or password/i.test(body)) throw new Error("Polestar rejected the login details");
      const action = body.match(/"loginAction"\s*:\s*("[^"]+")/);
      const page = body.match(/"pageId"\s*:\s*"([^"]+)"/);
      if (submitted || !action || (page && page[1] !== "login")) {
        throw new Error("Polestar requires another sign-in step. Check your account in Safari.");
      }
      const target = JSON.parse(action[1]).replace(/&amp;/g, "&");
      url = target.startsWith("/") ? auth + target : target;
      if (!url.startsWith(auth + "/realms/polestar/login-actions/authenticate?")) {
        throw new Error("Unexpected Polestar sign-in form");
      }
      post = true;
      continue;
    }
    const legacy = body.match(/\/as\/([a-zA-Z0-9]+)\/resume/);
    if (!submitted && legacy) {
      return { pathToken: legacy[1], cookie: Array.from(jar, ([k,v]) => k + "=" + v).join("; ") };
    }
    throw new Error("Unrecognized Polestar ID page");
  }
  throw new Error("Too many Polestar login redirects");
}

async function getApiToken(tokenRequestCode) {
  const req = new Request(`https://polestarid.eu.polestar.com/as/token.oauth2`);
  req.method = "POST";
  req.headers = {
    "Content-Type": "application/x-www-form-urlencoded",
  };

  req.body = getUrlEncodedParams({
    grant_type: "authorization_code",
    code: tokenRequestCode,
    code_verifier: CODE_VERIFIER,
    client_id: CLIENT_ID,
    redirect_uri: POLESTAR_REDIRECT_URI,
  });

  req.onRedirect = (redReq) => {
    return null;
  };
  const apiCreds = await req.loadJSON();
  return {
    access_token: apiCreds.access_token,
    refresh_token: apiCreds.refresh_token,
    expires_in: apiCreds.expires_in,
  };
}

async function getTelematics(accessToken) {
  if (!accessToken) {
    throw new Error("Not authenticated");
  }
  const searchParams = {
    query:
      "query CarTelematicsV2($vins:[String!]!) { carTelematicsV2(vins:$vins) { battery { vin batteryChargeLevelPercentage chargingStatusV2 estimatedChargingTimeToFullMinutes estimatedDistanceToEmptyKm timestamp { seconds nanos } } odometer { vin odometerMeters timestamp { seconds nanos } } } }",
    variables: { vins: [VIN] },
  };
  const req = new Request(POLESTAR_API_URL_V2);
  req.method = "POST";
  req.headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + accessToken,
  };
  req.body = JSON.stringify(searchParams);
  const response = await req.loadJSON();
  if (!response?.data) {
    throw new Error("No telematics data fetched");
  }
  return response.data;
}

async function getVehicles(accessToken) {
  if (!accessToken) {
    throw new Error("Not authenticated");
  }
  const searchParams = {
    query:
      "query GetConsumerCarsV2 { getConsumerCarsV2 { vin modelYear modelName pno34 structureWeek } }",
    variables: {},
  };
  const req = new Request(POLESTAR_API_URL_V2);
  req.method = "POST";
  req.headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + accessToken,
  };
  req.body = JSON.stringify(searchParams);
  const response = await req.loadJSON();
  const vehicleData = response?.data?.getConsumerCarsV2;
  if (!vehicleData) {
    throw new Error("No vehicle data fetched");
  }
  const vehicle =
    vehicleData.find((vehicle) => vehicle.vin === VIN) ?? vehicleData[0];
  if (!vehicle) {
    throw new Error(`No vehicle found with VIN ${VIN}`);
  }
  VIN = vehicle.vin;
  return vehicle;
}

async function getCarImages(accessToken, modelYear, pno34, structureWeek) {
  if (!accessToken) {
    throw new Error("Not authenticated");
  }
  if (!modelYear || !pno34 || !structureWeek) {
    console.warn(`Missing parameters for car images: modelYear=${modelYear} pno34=${pno34} structureWeek=${structureWeek}`);
    return null;
  }
  const searchParams = {
    operationName: "GetCarImages",
    query:
      "query GetCarImages($pno34: String!, $structureWeek: String!, $modelYear: String!, $locale: String) { getCarImages(pno34: $pno34 structureWeek: $structureWeek modelYear: $modelYear locale: $locale) { transparent { url angle } opaque { url angle } } }",
    variables: { pno34, structureWeek, modelYear: String(modelYear), locale: "en" },
  };
  const req = new Request(POLESTAR_API_PUBLIC_URL);
  req.method = "POST";
  req.headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + accessToken,
    "x-api-key": PUBLIC_API_KEY,
  };
  req.body = JSON.stringify(searchParams);
  const response = await req.loadJSON();
  const carImages = response?.data?.getCarImages;
  if (!carImages) {
    console.warn("No car images fetched: " + JSON.stringify(response?.errors));
    return null;
  }
  return carImages;
}

async function loadImage(url) {
  const req = new Request(url);
  return req.loadImage();
}

function getUrlEncodedParams(object) {
  return Object.keys(object)
    .map((key) => `${key}=${encodeURIComponent(object[key])}`)
    .join("&");
}

/*************
 * Formatters
 *************/
function getBatteryPercentColor(percent) {
  if (percent > MIN_SOC_GREEN) {
    return Color.green();
  } else if (percent > MIN_SOC_ORANGE) {
    return Color.orange();
  } else {
    return Color.red();
  }
}

function getBatteryIcon(batteryPercent, isConnected, isCharging) {
  let icon;
  let iconColor;
  if (isCharging) {
    icon = SFSymbol.named("bolt.fill");
    iconColor = Color.green();
  } else if (isConnected) {
    icon = SFSymbol.named("bolt.badge.xmark");
    iconColor = Color.red();
  } else {
    let percentRounded = 0;
    iconColor = Color.red();
    if (batteryPercent > 90) {
      percentRounded = 100;
    } else if (batteryPercent > 60) {
      percentRounded = 75;
    } else if (batteryPercent > 40) {
      percentRounded = 50;
    } else if (batteryPercent > 10) {
      percentRounded = 25;
    }
    iconColor = getBatteryPercentColor(batteryPercent);
    icon = SFSymbol.named(`battery.${percentRounded}`);
  }
  return { batteryIcon: icon, batteryIconColor: iconColor };
}
