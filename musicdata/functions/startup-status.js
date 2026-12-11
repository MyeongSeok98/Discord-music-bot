const STATUS_TITLE = '🟢 야니네코봇 정상 운영 중이다냐';
const OFFLINE_TITLE = '🔴 야니네코봇이 잠시 쉬는 중이다냐';

async function updateStatus(guild, botId, offline, { now = new Date(), warn = console.warn } = {}) {
  try {
    if (!guild) throw new Error('DEVGUILD_ID 서버를 찾을 수 없습니다.');
    const channels = await guild.channels.fetch();
    const channel = channels.find(c => c?.name === '🐱봇-상태' && c.type === 'GUILD_TEXT');
    if (!channel) throw new Error('개발 서버에 🐱봇-상태 텍스트 채널이 없습니다.');

    const parts = Object.fromEntries(new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: true,
    }).formatToParts(now).map(part => [part.type, part.value]));
    const timestamp = `${parts.month}월 ${parts.day}일 ${parts.dayPeriod} ${parts.hour}:${parts.minute}`;
    const payload = {
      content: offline
        ? `${OFFLINE_TITLE}\n\n음악 재생: 이용 불가\n종료 시각: ${timestamp}`
        : `${STATUS_TITLE}\n\n음악 재생: 재생 대기\n마지막 상태 확인: ${timestamp}`,
      allowedMentions: { parse: [] },
    };
    // A dedicated status channel keeps the previous startup message in recent history.
    const messages = await channel.messages.fetch({ limit: 100 });
    const previous = messages.find(m => m.author.id === botId &&
      [STATUS_TITLE, OFFLINE_TITLE].some(title => m.content.startsWith(title)));
    if (previous) await previous.edit(payload);
    else if (!offline) await channel.send(payload);
  } catch (error) {
    warn(`[봇 상태] 업데이트 실패: ${error.message}`);
  }
}

const updateStartupStatus = (guild, botId, options) => updateStatus(guild, botId, false, options);
const updateShutdownStatus = (guild, botId, options) => updateStatus(guild, botId, true, options);

module.exports = { updateStartupStatus, updateShutdownStatus };
