// Готови примери на Pine v6. Членовете ги отварят, сменят и пускат.
const EXAMPLES=[
['EMA кръстосване','Две средни и стрелки при кръстосване',`//@version=6
indicator("EMA кръстосване", overlay=true)
fastLen = input.int(9, "Бърза EMA", minval=1)
slowLen = input.int(21, "Бавна EMA", minval=1)
fast = ta.ema(close, fastLen)
slow = ta.ema(close, slowLen)
up = ta.crossover(fast, slow)
dn = ta.crossunder(fast, slow)
plot(fast, "Бърза", color.blue, 2)
plot(slow, "Бавна", color.orange, 2)
plotshape(up, "Нагоре", shape.triangleup, location.belowbar, color.blue, size=size.small)
plotshape(dn, "Надолу", shape.triangledown, location.abovebar, color.red, size=size.small)`],
['VWAP за деня','Средна цена, претеглена с обема, от началото на деня',`//@version=6
indicator("VWAP за деня", overlay=true)
newDay = ta.change(dayofmonth) != 0
var float pv = 0.0
var float vv = 0.0
if newDay
    pv := 0.0
    vv := 0.0
pv += hlc3 * volume
vv += volume
plot(vv > 0 ? pv / vv : na, "VWAP", color.white, 2)`],
['Supertrend','Посока по ATR, цветът се сменя при обръщане',`//@version=6
indicator("Supertrend", overlay=true)
factor = input.float(3.0, "Множител", step=0.1)
len = input.int(10, "ATR период", minval=1)
[st, dir] = ta.supertrend(factor, len)
plot(dir < 0 ? st : na, "Нагоре", color.blue, 2, plot.style_linebr)
plot(dir > 0 ? st : na, "Надолу", color.red, 2, plot.style_linebr)`],
['Ichimoku','Облак, Tenkan и Kijun',`//@version=6
indicator("Ichimoku", overlay=true)
mid(int len) => math.avg(ta.lowest(len), ta.highest(len))
tenkan = mid(input.int(9, "Tenkan"))
kijun = mid(input.int(26, "Kijun"))
spanA = math.avg(tenkan, kijun)
spanB = mid(input.int(52, "Span B"))
plot(tenkan, "Tenkan", color.blue)
plot(kijun, "Kijun", color.red)
a = plot(spanA, "Span A", color.new(color.blue, 40), offset=25)
b = plot(spanB, "Span B", color.new(color.red, 40), offset=25)
fill(a, b, spanA > spanB ? color.new(color.blue, 85) : color.new(color.red, 85))`],
['Стохастичен RSI','Две линии между 0 и 100',`//@version=6
indicator("Стохастичен RSI")
len = input.int(14, "Период", minval=1)
r = ta.rsi(close, len)
k = ta.sma(ta.stoch(r, r, r, len), 3)
d = ta.sma(k, 3)
plot(k, "K", color.blue, 2)
plot(d, "D", color.orange)
h1 = hline(80, "Горе")
h2 = hline(20, "Долу")
fill(h1, h2, color.new(color.blue, 92))`],
['ATR','Колко се движи пазарът средно на свещ',`//@version=6
indicator("ATR")
plot(ta.atr(input.int(14, "Период", minval=1)), "ATR", color.orange, 2)`],
['Върхове и дъна','Отбелязва местните върхове и дъна',`//@version=6
indicator("Върхове и дъна", overlay=true, max_labels_count=100)
n = input.int(10, "Свещи от всяка страна", minval=2)
ph = ta.pivothigh(n, n)
pl = ta.pivotlow(n, n)
if not na(ph)
    label.new(bar_index - n, ph, str.tostring(ph, format.mintick), style=label.style_label_down, color=color.red, textcolor=color.white, size=size.small)
if not na(pl)
    label.new(bar_index - n, pl, str.tostring(pl, format.mintick), style=label.style_label_up, color=color.blue, textcolor=color.white, size=size.small)`],
['Стратегия: тест на минали данни','Пример за тест. Минали резултати не са обещание за бъдещи',`//@version=6
strategy("Тест на EMA", overlay=true, initial_capital=10000, default_qty_type=strategy.percent_of_equity, default_qty_value=100, commission_type=strategy.commission.percent, commission_value=0.05)
fast = ta.ema(close, input.int(20, "Бърза"))
slow = ta.ema(close, input.int(50, "Бавна"))
if ta.crossover(fast, slow)
    strategy.entry("Лонг", strategy.long)
if ta.crossunder(fast, slow)
    strategy.close("Лонг")
plot(fast, "Бърза", color.blue)
plot(slow, "Бавна", color.orange)`]];
