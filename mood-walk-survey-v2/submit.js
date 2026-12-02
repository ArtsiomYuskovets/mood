const TELEGRAM_BOT_TOKEN = '9025371620:AAF5K2e3EfmALokhx6k0VAP1zABKAzCfXAE';
const TELEGRAM_CHAT_ID = '673212748';

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { day, mood, good = '', walk, yesTime = '', altDate = '', altTime = '', extra = '', website = '' } = req.body || {};
  if (website) return res.status(200).json({ ok: true });

  const days = ['Прекрасно!', 'Хорошо', 'Обычно', 'Так себе'];
  const walks = ['Да, конечно!', 'Да, с удовольствием!', 'Не могу в четверг', 'Пока не уверена'];

  if (!days.includes(day) || !walks.includes(walk) ||
      !Number.isInteger(Number(mood)) || Number(mood) < 1 || Number(mood) > 10 ||
      [good, extra, yesTime, altDate, altTime].some(v => typeof v !== 'string' || v.length > 700)) {
    return res.status(400).json({ error: 'Проверь ответы и попробуй ещё раз.' });
  }
  if (walk.startsWith('Да') && !yesTime) return res.status(400).json({ error: 'Укажи удобное время.' });
  if (walk === 'Не могу в четверг' && !/^\d{4}-\d{2}-\d{2}$/.test(altDate)) return res.status(400).json({ error: 'Укажи другую дату прогулки.' });

  const esc = (s = '') => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const rows = [
    ['Как прошёл день', day],
    ['Настроение', `${Number(mood)} / 10`],
    ['Что порадовало', good.trim() || 'Не указано'],
    ['Прогулка', walk],
    ...(yesTime ? [['Время в четверг', yesTime]] : []),
    ...(altDate ? [['Предложенная дата', altDate]] : []),
    ...(altTime ? [['Время в другую дату', altTime]] : []),
    ['Дополнительно', extra.trim() || 'Не указано']
  ];

  const text =
    '<b>💌 Новые ответы на опрос</b>\n\n' +
    rows.map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).join('\n') +
    '\n\n<i>Голубь-почтальон доставил секретное сообщение 🕊️</i>';

  try {
    const r = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });

    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.ok) {
      console.error('Telegram error:', data);
      return res.status(502).json({ error: 'Сообщение не удалось отправить. Попробуй ещё раз позже.' });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Внутренняя ошибка отправки. Попробуй позже.' });
  }
};