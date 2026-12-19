const ccxt = require('ccxt');

const EXCHANGES = ['binance', 'mexc', 'bitget'];

async function getExchange(id) {
  const exchange = new ccxt[id]({
    enableRateLimit: true,
    timeout: 15000
  });
  await exchange.loadMarkets();
  return exchange;
}

module.exports = async (req, res) => {
  try {
    const minSpread = Number(process.env.MIN_SPREAD_BPS || 100);
    const budget = Number(process.env.QUOTE_BUDGET || 100);
    const feePct = Number(process.env.TAKER_FEE_PCT || 0.1);

    const exchanges = {};
    for (const id of EXCHANGES) {
      exchanges[id] = await getExchange(id);
    }

    const common = Object.keys(exchanges.binance.markets).filter(symbol =>
      symbol.endsWith('/USDT') &&
      exchanges.mexc.markets[symbol] &&
      exchanges.bitget.markets[symbol] &&
      exchanges.binance.markets[symbol].active !== false &&
      exchanges.mexc.markets[symbol].active !== false &&
      exchanges.bitget.markets[symbol].active !== false
    );

    const symbols = common.slice(0, Number(process.env.MAX_SYMBOLS || 80));
    const results = [];

    for (const symbol of symbols) {
      const books = {};

      for (const id of EXCHANGES) {
        try {
          books[id] = await exchanges[id].fetchOrderBook(symbol, 10);
        } catch {
          books[id] = null;
        }
      }

      for (const buy of EXCHANGES) {
        for (const sell of EXCHANGES) {
          if (buy === sell || !books[buy] || !books[sell]) continue;

          const ask = books[buy].asks?.[0]?.[0];
          const bid = books[sell].bids?.[0]?.[0];

          if (!ask || !bid || bid <= ask) continue;

          const grossBps = ((bid - ask) / ask) * 10000;
          const netBps = grossBps - (feePct * 2 * 100);

          if (netBps < minSpread) continue;

          const buyDepth = books[buy].asks.reduce(
            (sum, level) => sum + level[0] * level[1], 0
          );
          const sellDepth = books[sell].bids.reduce(
            (sum, level) => sum + level[0] * level[1], 0
          );

          results.push({
            symbol,
            buyExchange: buy,
            sellExchange: sell,
            buyPrice: ask,
            sellPrice: bid,
            grossSpreadBps: Number(grossBps.toFixed(2)),
            netSpreadBps: Number(netBps.toFixed(2)),
            estimatedProfit: Number((budget * netBps / 10000).toFixed(4)),
            buyDepth: Number(buyDepth.toFixed(2)),
            sellDepth: Number(sellDepth.toFixed(2)),
            checkedAt: new Date().toISOString()
          });
        }
      }
    }

    results.sort((a, b) => b.netSpreadBps - a.netSpreadBps);

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      success: true,
      scanner: 'ArbScope Pro',
      minimumNetSpreadBps: minSpread,
      quoteBudgetUSDT: budget,
      feePercentPerSide: feePct,
      opportunities: results,
      scannedSymbols: symbols.length,
      exchanges: EXCHANGES,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
