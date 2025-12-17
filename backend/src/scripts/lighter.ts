import { CandlestickApi, ServerConfiguration, IsomorphicFetchHttpLibrary } from '../../../lighter-sdk-ts/generated';
import { SignerClient } from '../../../lighter-sdk-ts/signer';
import { NonceManagerType } from '../../../lighter-sdk-ts/nonce_manager';

export const MARKETS = {
  BTC: {
    marketId: 1,
    qtyDecimals: 100000,
    priceDecimals: 10,
    clientOrderIndex: 0,
  },
  ETH: {
    marketId: 0,
    qtyDecimals: 100000,
    priceDecimals: 100,
    clientOrderIndex: 1,
  },
  SOL: {
    marketId: 2,
    qtyDecimals: 1000,
    priceDecimals: 1000,
    clientOrderIndex: 2,
  },
};

const BASE_URL = process.env.LIGHTER_BASE_URL || 'https://mainnet.zklighter.elliot.ai';

export async function execute(type: 'LONG' | 'SHORT', qty: number, asset: 'BTC' | 'ETH' | 'SOL') {
  const API_KEY = process.env.API_KEY || '';
  const API_KEY_INDEX = parseInt(process.env.API_KEY_INDEX || '0');
  const ACCOUNT_INDEX = parseInt(process.env.ACCOUNT_INDEX || '0');
  console.log('debug', {
    API_KEY,
    API_KEY_INDEX,
    ACCOUNT_INDEX,
  });
  const marketIndex = MARKETS[asset].marketId;
  const client = await SignerClient.create({
    url: BASE_URL,
    privateKey: API_KEY,
    apiKeyIndex: API_KEY_INDEX,
    accountIndex: ACCOUNT_INDEX,
    nonceManagementType: NonceManagerType.API,
  });
  if (typeof (client as any).initialize === 'function') {
    await (client as any).initialize();
  }
  const candleStickApi = new CandlestickApi({
    baseServer: new ServerConfiguration<{}>(BASE_URL, {}),
    httpApi: new IsomorphicFetchHttpLibrary(),
    middleware: [],
    authMethods: {},
  });
  const candleStickData = await candleStickApi.candlesticks(marketIndex, '1m', Date.now() - 1000 * 60 * 5, Date.now(), 1, false);
  const latestPrice = candleStickData.candlesticks[candleStickData.candlesticks.length - 1]?.close;
  if (!latestPrice) {
    throw new Error('No latest price found');
  }
  console.log('latestPrice', latestPrice);
  const isAsk = type === 'SHORT';
  const baseAmount = Math.round(qty * MARKETS[asset].qtyDecimals);

  const slip = 0.05; // 5% for now
  const limitPrice = type === 'LONG' ? latestPrice * (1 + slip) : latestPrice * (1 - slip);
  // creates a limit order to buy 1.0 SOL at 170000 (170 USDC)
  const res = await client.createOrder({
    marketIndex,
    clientOrderIndex: MARKETS[asset].clientOrderIndex,
    baseAmount,
    price: Math.floor(limitPrice * MARKETS[asset].priceDecimals),
    isAsk,
    orderType: SignerClient.ORDER_TYPE_MARKET,
    timeInForce: SignerClient.ORDER_TIME_IN_FORCE_IMMEDIATE_OR_CANCEL,
    reduceOnly: 0,
    triggerPrice: SignerClient.NIL_TRIGGER_PRICE,
    orderExpiry: SignerClient.DEFAULT_IOC_EXPIRY,
  });
  console.log('executing trade on lighter', res);
  console.log(`${asset}, ${qty}, ${type}, ${API_KEY}, ${API_KEY_INDEX}, ${ACCOUNT_INDEX}`);
}
