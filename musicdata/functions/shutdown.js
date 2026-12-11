function registerShutdown({ notify, cleanup, processLike = process, timeoutMs = 8000, warn = console.warn }) {
  let stopping = false;
  processLike.on('SIGINT', async () => {
    if (stopping) return;
    stopping = true;
    const deadline = setTimeout(() => {
      warn('[봇 종료] 종료 대기 시간을 초과하여 종료합니다.');
      processLike.exit(0);
    }, timeoutMs);
    try {
      try { await notify(); }
      catch (error) { warn(`[봇 종료] 상태 업데이트 실패: ${error.message}`); }
      await cleanup();
    } catch (error) {
      warn(`[봇 종료] 연결 정리 실패: ${error.message}`);
    } finally {
      clearTimeout(deadline);
      processLike.exit(0);
    }
  });
  return { get stopping() { return stopping; } };
}

module.exports = { registerShutdown };
