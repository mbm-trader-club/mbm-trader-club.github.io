/* Пазарите с оригиналните им имена, както в TradingView: знак, име, борса.
   Крипто, акциите и фондовете са договорите на Binance (в TradingView: BINANCE:NVDAUSDT.P) и цените им са същите като там.
   Металите са спот цена в долари (spot.js). Енергията, валутите и индексите се отварят с графиката на TradingView. */
(function(g){'use strict';
const S=`TSLA|Tesla, Inc.|NASDAQ
INTC|Intel Corporation|NASDAQ
HOOD|Robinhood Markets, Inc.|NASDAQ
MSTR|Strategy Inc|NASDAQ
AMZN|Amazon.com, Inc.|NASDAQ
COIN|Coinbase Global, Inc.|NASDAQ
PLTR|Palantir Technologies Inc.|NASDAQ
META|Meta Platforms, Inc.|NASDAQ
NVDA|NVIDIA Corporation|NASDAQ
GOOGL|Alphabet Inc. Class A|NASDAQ
AAPL|Apple Inc.|NASDAQ
MSFT|Microsoft Corporation|NASDAQ
MU|Micron Technology, Inc.|NASDAQ
SNDK|Sandisk Corporation|NASDAQ
AVGO|Broadcom Inc.|NASDAQ
AMD|Advanced Micro Devices, Inc.|NASDAQ
QCOM|QUALCOMM Incorporated|NASDAQ
USAR|USA Rare Earth, Inc.|NASDAQ
LITE|Lumentum Holdings Inc.|NASDAQ
CSCO|Cisco Systems, Inc.|NASDAQ
MRVL|Marvell Technology, Inc.|NASDAQ
CRWV|CoreWeave, Inc.|NASDAQ
WMT|Walmart Inc.|NASDAQ
RKLB|Rocket Lab Corporation|NASDAQ
NBIS|Nebius Group N.V.|NASDAQ
WDC|Western Digital Corporation|NASDAQ
ARM|Arm Holdings plc|NASDAQ
FLNC|Fluence Energy, Inc.|NASDAQ
ASTS|AST SpaceMobile, Inc.|NASDAQ
IREN|IREN Limited|NASDAQ
ONDS|Ondas Holdings Inc.|NASDAQ
AMAT|Applied Materials, Inc.|NASDAQ
CRWD|CrowdStrike Holdings, Inc.|NASDAQ
CRDO|Credo Technology Group Holding Ltd|NASDAQ
AAOI|Applied Optoelectronics, Inc.|NASDAQ
AXTI|AXT Inc|NASDAQ
NFLX|Netflix, Inc.|NASDAQ
COST|Costco Wholesale Corporation|NASDAQ
EBAY|eBay Inc.|NASDAQ
ZM|Zoom Communications, Inc.|NASDAQ
DKNG|DraftKings Inc.|NASDAQ
RIVN|Rivian Automotive, Inc.|NASDAQ
ADBE|Adobe Inc.|NASDAQ
ASML|ASML Holding N.V.|NASDAQ
LRCX|Lam Research Corporation|NASDAQ
KLAC|KLA Corporation|NASDAQ
ALAB|Astera Labs, Inc.|NASDAQ
SMCI|Super Micro Computer, Inc.|NASDAQ
TXN|Texas Instruments Incorporated|NASDAQ
TER|Teradyne, Inc.|NASDAQ
TTWO|Take-Two Interactive Software, Inc.|NASDAQ
WEN|The Wendy's Company|NASDAQ
APP|AppLovin Corporation|NASDAQ
SOFI|SoFi Technologies, Inc.|NASDAQ
PANW|Palo Alto Networks, Inc.|NASDAQ
PYPL|PayPal Holdings, Inc.|NASDAQ
SHOP|Shopify Inc.|NASDAQ
DJT|Trump Media & Technology Group Corp.|NASDAQ
MRNA|Moderna, Inc.|NASDAQ
TEM|Tempus AI, Inc.|NASDAQ
MARA|MARA Holdings, Inc.|NASDAQ
PDD|PDD Holdings Inc.|NASDAQ
DDOG|Datadog, Inc.|NASDAQ
TEAM|Atlassian Corporation|NASDAQ
MDB|MongoDB, Inc.|NASDAQ
ZS|Zscaler, Inc.|NASDAQ
GTLB|GitLab Inc.|NASDAQ
GPRO|GoPro, Inc.|NASDAQ
HUT|Hut 8 Corp.|NASDAQ
APLD|Applied Digital Corporation|NASDAQ
TWST|Twist Bioscience Corporation|NASDAQ
RUM|Rumble Inc.|NASDAQ
CRML|Critical Metals Corp.|NASDAQ
VKTX|Viking Therapeutics, Inc.|NASDAQ
AKAM|Akamai Technologies, Inc.|NASDAQ
SNPS|Synopsys, Inc.|NASDAQ
CEG|Constellation Energy Corporation|NASDAQ
IBKR|Interactive Brokers Group, Inc.|NASDAQ
AMGN|Amgen Inc.|NASDAQ
MELI|MercadoLibre, Inc.|NASDAQ
FTNT|Fortinet, Inc.|NASDAQ
CRCL|Circle Internet Group, Inc.|NYSE
TSM|Taiwan Semiconductor Manufacturing Company Ltd.|NYSE
BABA|Alibaba Group Holding Limited|NYSE
ORCL|Oracle Corporation|NYSE
DIS|The Walt Disney Company|NYSE
UBER|Uber Technologies, Inc.|NYSE
HD|The Home Depot, Inc.|NYSE
JPM|JPMorgan Chase & Co.|NYSE
V|Visa Inc.|NYSE
BRKB|Berkshire Hathaway Inc. Class B|NYSE
BE|Bloom Energy Corporation|NYSE
COHR|Coherent Corp.|NYSE
LLY|Eli Lilly and Company|NYSE
NVO|Novo Nordisk A/S|NYSE
NOK|Nokia Corporation|NYSE
DELL|Dell Technologies Inc.|NYSE
IBM|International Business Machines Corporation|NYSE
NOW|ServiceNow, Inc.|NYSE
CRM|Salesforce, Inc.|NYSE
BX|Blackstone Inc.|NYSE
HPE|Hewlett Packard Enterprise Company|NYSE
HIMS|Hims & Hers Health, Inc.|NYSE
GME|GameStop Corp.|NYSE
GLW|Corning Incorporated|NYSE
CIEN|Ciena Corporation|NYSE
SONY|Sony Group Corporation|NYSE
CAT|Caterpillar Inc.|NYSE
GEV|GE Vernova Inc.|NYSE
VRT|Vertiv Holdings Co|NYSE
SNOW|Snowflake Inc.|NYSE
GS|The Goldman Sachs Group, Inc.|NYSE
KO|The Coca-Cola Company|NYSE
RDDT|Reddit, Inc.|NYSE
NET|Cloudflare, Inc.|NYSE
VST|Vistra Corp.|NYSE
MRK|Merck & Co., Inc.|NYSE
IONQ|IonQ, Inc.|NYSE
PATH|UiPath Inc.|NYSE
AMC|AMC Entertainment Holdings, Inc.|NYSE
ANET|Arista Networks, Inc.|NYSE
OKLO|Oklo Inc.|NYSE
CVNA|Carvana Co.|NYSE
XOM|Exxon Mobil Corporation|NYSE
ACN|Accenture plc|NYSE
MP|MP Materials Corp.|NYSE
UNH|UnitedHealth Group Incorporated|NYSE
NKE|NIKE, Inc.|NYSE
MCD|McDonald's Corporation|NYSE
RDW|Redwire Corporation|NYSE
BAC|Bank of America Corporation|NYSE
MDT|Medtronic plc|NYSE
EQT|EQT Corporation|NYSE
STM|STMicroelectronics N.V.|NYSE
ABBV|AbbVie Inc.|NYSE
SMR|NuScale Power Corporation|NYSE
OXY|Occidental Petroleum Corporation|NYSE
PFE|Pfizer Inc.|NYSE
NU|Nu Holdings Ltd.|NYSE
CCJ|Cameco Corporation|NYSE
ETN|Eaton Corporation plc|NYSE
JNJ|Johnson & Johnson|NYSE
NIO|NIO Inc.|NYSE
RBLX|Roblox Corporation|NYSE
BMNR|BitMine Immersion Technologies, Inc.|`,
F=`SPY|SPDR S&P 500 ETF Trust|AMEX
QQQ|Invesco QQQ Trust, Series 1|NASDAQ
IWM|iShares Russell 2000 ETF|AMEX
IVV|iShares Core S&P 500 ETF|AMEX
TQQQ|ProShares UltraPro QQQ|NASDAQ
SQQQ|ProShares UltraPro Short QQQ|NASDAQ
SOXL|Direxion Daily Semiconductor Bull 3X Shares|AMEX
SOXS|Direxion Daily Semiconductor Bear 3X Shares|AMEX
SOXX|iShares Semiconductor ETF|NASDAQ
SMH|VanEck Semiconductor ETF|NASDAQ
TZA|Direxion Daily Small Cap Bear 3X Shares|AMEX
KORU|Direxion Daily South Korea Bull 3X Shares|AMEX
EWJ|iShares MSCI Japan ETF|AMEX
EWZ|iShares MSCI Brazil ETF|AMEX
EWY|iShares MSCI South Korea ETF|AMEX
EWT|iShares MSCI Taiwan ETF|AMEX
EIDO|iShares MSCI Indonesia ETF|AMEX
XLE|Energy Select Sector SPDR Fund|AMEX
XBI|SPDR S&P Biotech ETF|AMEX
URNM|Sprott Uranium Miners ETF|AMEX
GDX|VanEck Gold Miners ETF|AMEX
IBIT|iShares Bitcoin Trust ETF|NASDAQ
BITO|ProShares Bitcoin ETF|AMEX
UVXY|ProShares Ultra VIX Short-Term Futures ETF|
TMF|Direxion Daily 20+ Year Treasury Bull 3X Shares|AMEX
TBT|ProShares UltraShort 20+ Year Treasury|AMEX
IGV|iShares Expanded Tech-Software Sector ETF|
NVDL|GraniteShares 2x Long NVDA Daily ETF|NASDAQ
TSLL|Direxion Daily TSLA Bull 2X Shares|NASDAQ`,
C='BTC|Bitcoin,ETH|Ethereum,SOL|Solana,BNB|BNB,XRP|XRP,DOGE|Dogecoin,ADA|Cardano,LINK|Chainlink,AVAX|Avalanche,LTC|Litecoin,DOT|Polkadot,TRX|TRON,SUI|Sui,NEAR|NEAR Protocol,HYPE|Hyperliquid,ZEC|Zcash,TAO|Bittensor,UNI|Uniswap,AAVE|Aave,BCH|Bitcoin Cash,PAXG|PAX Gold,XAUT|Tether Gold,ALGO|Algorand,FIL|Filecoin,XMR|Monero,ARB|Arbitrum,OP|Optimism,XLM|Stellar,INJ|Injective,HBAR|Hedera,APT|Aptos,ICP|Internet Computer,ATOM|Cosmos,WLD|Worldcoin,DASH|Dash,ENA|Ethena,ONDO|Ondo,1000PEPE|1000PEPE,1000SHIB|1000SHIB,ETC|Ethereum Classic,ENJ|Enjin Coin,STRK|Starknet,FET|Artificial Superintelligence Alliance,MINA|Mina,QNT|Quant,ZRO|LayerZero,CKB|Nervos Network,PENGU|Pudgy Penguins,TRUMP|OFFICIAL TRUMP,TON|Toncoin';
/* другите дялове и фондове на Binance, на които не сме проверили името: излизат със знака си */
const REST='PAYP,DRAM,CBRS,SPCX,QNTX,BBX,STXX,MVLL,STRC,KSTR,BSP,BOT,INTW,SNXX,BNC,FWDI,SKHY,MUU,SHAZ,PENG,LYTE,SKUU,SKDD,RAM,CYPH,AGPU,BWET,SECZ,USDEX,ZCSH,MSTU,EWZS,FRHC,ANT,ARTY,AMDL,DAMD,NVD,ANDD,ANUU';
// знак на Binance: [знак, име, борса, вид, знак в TradingView, български думи за търсене]
const M={XAUUSDT:['XAUUSD','Gold Spot / U.S. Dollar','SPOT','m','OANDA:XAUUSD','злато gold xauusdt'],XAGUSDT:['XAGUSD','Silver / U.S. Dollar','SPOT','m','OANDA:XAGUSD','сребро silver xagusdt'],XPTUSDT:['XPTUSD','Platinum / U.S. Dollar','SPOT','m','OANDA:XPTUSD','платина platinum xptusdt'],XPDUSDT:['XPDUSD','Palladium / U.S. Dollar','SPOT','m','OANDA:XPDUSD','паладий palladium xpdusdt'],
 BZUSDT:['BZUSDT.P','Brent Crude Oil','BINANCE','e','OANDA:BCOUSD','петрол брент oil ukoil'],CLUSDT:['CLUSDT.P','WTI Crude Oil','BINANCE','e','OANDA:WTICOUSD','петрол oil usoil wti'],NATGASUSDT:['NATGASUSDT.P','Natural Gas','BINANCE','e','OANDA:NATGASUSD','природен газ gas'],COPPERUSDT:['COPPERUSDT.P','Copper','BINANCE','e','OANDA:XCUUSD','мед copper']};
const BG={BTC:'биткойн',ETH:'етер',SPY:'s&p 500 sp500',QQQ:'nasdaq 100 насдак',IWM:'russell 2000',GOOGL:'google',META:'facebook',MSTR:'microstrategy',EWJ:'япония',EWZ:'бразилия',EWY:'южна корея',EWT:'тайван'};
for(const[t,k]of[[S,'s'],[F,'i']])for(const l of t.split('\n')){const[a,n,x]=l.split('|');M[a+'USDT']=[a+'USDT.P',n,'BINANCE',k,(x?x+':':'')+(a==='BRKB'?'BRK.B':a),(BG[a]||'')+' '+a]}
for(const a of REST.split(','))M[a+'USDT']=[a+'USDT.P',a+' / TetherUS','BINANCE','s','BINANCE:'+a+'USDT.P',''];
for(const x of C.split(',')){const[a,n]=x.split('|');M[a+'USDT']=[a+'USDT.P',n+' / TetherUS','BINANCE','c','BINANCE:'+a+'USDT.P',BG[a]||'']}
/* само в графиката на TradingView: [знак, име, борса, вид, думи за търсене, най-близкият пазар на нашата графика] */
const T={'FX:EURUSD':['EURUSD','Euro / U.S. Dollar','FXCM','f','евро долар'],'FX:GBPUSD':['GBPUSD','British Pound / U.S. Dollar','FXCM','f','паунд'],'FX:USDJPY':['USDJPY','U.S. Dollar / Japanese Yen','FXCM','f','йена'],'FX:USDCHF':['USDCHF','U.S. Dollar / Swiss Franc','FXCM','f','франк'],'FX:AUDUSD':['AUDUSD','Australian Dollar / U.S. Dollar','FXCM','f','австралийски'],'FX:USDCAD':['USDCAD','U.S. Dollar / Canadian Dollar','FXCM','f','канадски'],'FX:EURJPY':['EURJPY','Euro / Japanese Yen','FXCM','f','евро йена'],'FX:GBPJPY':['GBPJPY','British Pound / Japanese Yen','FXCM','f','паунд йена'],
 'CAPITALCOM:DXY':['DXY','US Dollar Index','Capital.com','i','индекс на долара'],'FOREXCOM:SPXUSD':['SPX500','S&P 500 Index','FOREXCOM','i','sp500 spx us500','SPYUSDT'],'FOREXCOM:NSXUSD':['NAS100','US 100 Cash CFD','FOREXCOM','i','nasdaq 100 насдак ndx us100','QQQUSDT'],'FOREXCOM:DJI':['US30','Dow Jones Industrial Average Index','FOREXCOM','i','дау джоунс dji'],'OANDA:DE30EUR':['DE30EUR','Germany 30','OANDA','i','дакс dax германия ger40'],'OANDA:JP225USD':['JP225USD','Japan 225','OANDA','i','nikkei 225 япония','EWJUSDT'],'OANDA:UK100GBP':['UK100GBP','UK 100','OANDA','i','ftse 100 англия']};
const CAT=[['m','Metals'],['e','Energy'],['c','Crypto'],['i','Indices'],['s','Stocks'],['f','Forex']];
/* енергията на графиката на OANDA в TradingView е със знака и името оттам */
const OA={BZUSDT:['BCOUSD','Brent Crude Oil'],CLUSDT:['WTICOUSD','West Texas Oil'],NATGASUSDT:['NATGASUSD','CFDs on Natural Gas'],COPPERUSDT:['XCUUSD','CFDs on Copper (US$ / lb)']};
g.Markets={M,T,CAT,OA};
})(typeof self!=='undefined'?self:globalThis);
