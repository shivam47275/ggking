function randomMs(minMs, maxMs) {
    return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs
}

function setupLeaveRejoin(bot, createBot) {
    // Timers
    let leaveTimer = null
    let jumpTimer = null
    let jumpOffTimer = null

    // State
    let stopped = false

    function clearTimers() {
        if (leaveTimer) clearTimeout(leaveTimer)
        if (jumpTimer) clearTimeout(jumpTimer)
        if (jumpOffTimer) clearTimeout(jumpOffTimer)
        leaveTimer = jumpTimer = jumpOffTimer = null
    }

    function cleanup() {
        stopped = true
        clearTimers()
    }

    function scheduleNextJump() {
        if (stopped || !bot.entity) return

        bot.setControlState('jump', true)
        jumpOffTimer = setTimeout(() => {
            if (!stopped && bot.entity) {
                bot.setControlState('jump', false)
            }
        }, 300)

        // Random anti-AFK jump every 20s to 2m
        const nextJump = randomMs(20000, 2 * 60 * 1000)
        jumpTimer = setTimeout(scheduleNextJump, nextJump)
    }

    bot.once('spawn', () => {
        clearTimers()
        stopped = false

        // Stay connected for 2 to 5 minutes, then leave so index.js rejoins
        const stayTime = randomMs(2 * 60 * 1000, 5 * 60 * 1000)
        console.log(`[AFK] Leave/rejoin active — will leave in ${Math.round(stayTime / 1000)}s`)

        scheduleNextJump()

        leaveTimer = setTimeout(() => {
            if (stopped) return
            console.log('[AFK] Leaving server for scheduled rejoin...')
            cleanup()
            try {
                bot.quit()
            } catch (e) {
                // ignore if already closed
            }
        }, stayTime)
    })

    bot.on('end', () => {
        cleanup()
    })

    bot.on('kicked', () => {
        cleanup()
    })

    bot.on('error', () => {
        cleanup()
    })
}

module.exports = setupLeaveRejoin
