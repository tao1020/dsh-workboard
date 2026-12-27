window.__ModuleLoader__.load({
  id: 'dsh-workboard',
  factory(require) {
    const { createElement: h, useId, useEffect, useRef, useState, useSyncExternalStore, Fragment } = require('react')
    const id = 'dsh-workboard'
    const strings = {
      title: ['工作看板', 'Workboard'], items: ['工作项', 'Work items'], daily: ['每日回顾', 'Daily review'],
      open: ['未完成', 'Open'], unread: ['有新进展', 'Unread'], all: ['全部', 'All'],
      todo: ['待开始', 'To do'], active: ['进行中', 'In progress'], blocked: ['受阻', 'Blocked'], done: ['已完成', 'Done'],
      today: ['今天', 'Today'], previous: ['前一天', 'Previous day'], later: ['后一天', 'Next day'], date: ['回顾日期', 'Review date'],
      add: ['记一条', 'Add item'], quick: ['记下要做的事，回车保存', 'What needs doing? Press Enter to save'],
      search: ['搜索标题或编号', 'Search by title or ID'], searchHint: ['搜索', 'Search'],
      loading: ['正在加载…', 'Loading…'], save: ['保存', 'Save'], cancel: ['取消', 'Cancel'], close: ['关闭', 'Close'],
      reload: ['刷新', 'Refresh'], retry: ['重试', 'Retry'], saved: ['已保存', 'Saved'], created: ['已记下', 'Added'],
      complete: ['完成工作项', 'Complete item'], reopen: ['重新打开', 'Reopen'], status: ['工作状态', 'Status'],
      finishConfirm: ['确认整项已完成？', 'Finish this work item?'], finishBody: ['将停止所有关联会话的自动记录，已有记录会保留。重新打开后可再次关联。', 'Recording stops for all linked chats. History stays available. Link chats again after reopening.'],
      name: ['工作项标题', 'Item title'], rename: ['改名', 'Rename'], update: ['记进展', 'Add progress'],
      note: ['最新进展', 'Latest update'], noteHint: ['刚刚做完了什么？还卡在哪里？', 'What changed or is still blocked?'],
      next: ['下一步', 'Next'], nextHint: ['接下来要做什么？', 'What comes next?'],
      doing: ['正在做', 'In progress'], pending: ['待办', 'To do'], step: ['清单步骤', 'Checklist steps'],
      conditions: ['状态待核对', 'Conflicting steps'], conflictHint: ['这些步骤在不同会话中的状态不一致，暂不算完成。', 'Chats disagree about these steps. They are not counted as done.'],
      more: ['其余步骤可展开记录查看', 'More steps in activity history'], checkSources: ['按会话核对全部分歧', 'Compare all conflicts by chat'],
      mark: ['标为已读', 'Mark read'], marked: ['已读', 'Read'], sessions: ['关联会话', 'Linked chats'], from: ['来源', 'From'],
      expand: ['全部步骤', 'All steps'], history: ['进展记录', 'Activity history'], earlier: ['查看更早记录', 'Show earlier entries'],
      empty: ['先记下一件正在做的事', 'Start with one work item'], emptyHint: ['标题里写上编号或具体任务名。新会话提到它时，我会先核对；拿不准就问你。', 'Include a specific title or ticket ID. I’ll check the first message in a new chat and ask if I’m unsure.'],
      linkHint: ['在会话中输入 @ 选择工作项，或点击输入框下方的看板图标。', 'Type @ in a chat to choose this item, or use the board icon under the input.'],
      fresh: ['还没有进展', 'No progress yet'], freshHint: ['关联后会自动记下 AI 的步骤变化和本轮结论。', 'After linking, checklist changes and final replies are recorded automatically.'],
      filtered: ['没有符合条件的工作项', 'No matching items'], noNews: ['新进展都已读完', 'You’re all caught up'], noDay: ['这一天没有工作记录', 'No activity on this day'],
      recorded: ['记录', 'entries'], back: ['返回列表', 'Back to list'], details: ['查看工作项', 'View item'],
      noSession: ['还没有关联会话', 'No linked chats'], viewSession: ['回到会话', 'Open chat'],
      createdItem: ['新建工作项', 'Item created'], changedName: ['修改标题', 'Renamed'], linked: ['已关联', 'Linked'], unlinked: ['已解除关联', 'Unlinked'],
      automatic: ['已自动关联', 'Auto-linked'], number: ['编号吻合', 'Matching ticket'], titleMatch: ['标题吻合', 'Matching title'],
      reply: ['AI 结论摘录', 'AI reply excerpt'], plan: ['更新了清单', 'Checklist updated'], cleared: ['已清空本会话清单', 'Chat checklist cleared'],
      halt: ['本轮未完成', 'Turn incomplete'], error: ['运行出错', 'Run error'], limit: ['达到输出上限', 'Output limit reached'],
      amended: ['更新进展', 'Progress updated'], changed: ['状态变更', 'Status changed'], filter: ['筛选工作项', 'Filter items'],
      choose: ['关联工作项', 'Link work item'], linkedHere: ['本会话正在跟进', 'Tracking in this chat'], switch: ['切换到', 'Switch to'],
      link: ['关联', 'Link'], unlink: ['解除关联', 'Unlink'], unlinkConfirm: ['解除后停止记录本会话，历史进展仍然保留。', 'Stop recording this chat? Past activity will be kept.'],
      start: ['新建并关联', 'Create and link'], ask: ['要把本次工作关联到待办吗？', 'Link this work to a task?'], no: ['不关联', 'Don’t link'],
      askSwitch: ['切换到这个工作项吗？', 'Switch to this work item?'], keep: ['不切换', 'Keep current'],
      include: ['确认后带入本轮清单和结论', 'Includes this turn’s checklist and result'],
      chooseDetail: ['选择一项查看进展', 'Choose an item to view progress'],
      adopt: ['确认后会带入首轮已产生的清单和结果。', 'Confirm to include the first turn’s checklist and outcome.'],
      linkInfo: ['一个会话只跟进一项，同一项可关联多个会话。手动切换从下一轮开始记录。', 'A chat tracks one item. Many chats can share it. Manual changes take effect on the next turn.'],
      first: ['新会话会自动匹配，也可以用 @ 指定。', 'New chats match automatically. You can also specify an item with @.'],
      autoHint: ['已自动关联，可点击切换或解除', 'Auto-linked. Click to change or unlink.'],
      message: ['在会话里输入 @ 或', 'In a chat, type @ or'], copied: ['已复制引用', 'Reference copied'], copy: ['复制引用', 'Copy reference'],
      noCopy: ['无法复制，请手动复制编号。', 'Copy failed. Copy the reference manually.'],
      storage: ['无法读取本地看板，请刷新重试。', 'Unable to read the local board. Try refreshing.'],
      invalid: ['请检查输入内容或长度。', 'Check your input and its length.'], missing: ['找不到这个工作项。', 'Item not found.'],
      closed: ['这项工作已经完成，请先重新打开。', 'This item is done. Reopen it first.'],
      conflict: ['另一个会话刚更新了这项工作。请刷新并核对后再保存。', 'Another chat just changed this item. Refresh and check before saving.'],
      forbidden: ['仅限本机所有者使用。', 'Available only to the profile owner.'], session: ['请先在目标会话中发起一次工作，或用 @ 直接引用。', 'Start the chat first or use @ to reference the item.'],
      offline: ['暂时连不上工作看板。请刷新核对，不要重复提交。', 'Workboard is offline. Refresh before resubmitting.'],
      warning: ['有一条进展未能自动记录，请核对来源会话。', 'An automatic update was skipped. Check the source chat.'],
      local: ['仅本机', 'On this device'], overview: ['工作概览', 'Overview'], noStep: ['尚无清单', 'No checklist yet'],
      checkNew: ['已核对，保留草稿继续', 'Reviewed, keep my draft'], theirs: ['现在的内容', 'Current value'], none: ['未填写', 'Not set'],
      onDay: ['当天完成', 'Completed that day'], daySteps: ['当天有更新的清单', 'Checklists updated that day'],
      linkFail: ['该会话暂时无法打开。', 'This chat could not be opened.'], newest: ['回到最新记录', 'Show latest entries'],
      nextChanged: ['已更新下一步', 'Next action updated'],
    }
    const css = `
    .wb{--ink:var(--dsw-alias-label-primary);--sub:var(--dsw-alias-label-secondary);--line:var(--dsw-alias-border-l1);--rim:var(--dsw-alias-border-l2);--wash:var(--dsw-alias-bg-layer-1);--hover:var(--dsw-alias-interactive-bg-hover);--accent:var(--dsw-alias-brand-primary);--good:var(--dsw-alias-state-success-primary);--red:var(--dsw-alias-state-error-primary);--warn:var(--dsw-alias-state-warn-primary);color:var(--ink);font:inherit;font-size:14px;line-height:1.55;overflow-wrap:anywhere;text-align:start}
    .wb *,.wb *:before,.wb *:after{box-sizing:border-box}.wb :is(h1,h2,h3,p,ul,ol){margin:0}.wb h1{font-size:23px;line-height:1.35;font-weight:650;letter-spacing:-.5px}.wb h2{font-size:19px;font-weight:650;line-height:1.45}.wb h3{font-size:14px;font-weight:600}.wb small,.wb .muted{color:var(--sub);font-size:12px}.wb time,.wb .num{font-variant-numeric:tabular-nums}.wb svg{flex:none;vertical-align:middle}
    .wb :is(button,input,textarea,select){font:inherit;color:inherit;line-height:1.45;min-width:0}.wb :is(button,summary,select){cursor:pointer;touch-action:manipulation}.wb :is(button,input,textarea,select,summary):focus-visible{outline:2px solid var(--accent);outline-offset:2px}.wb button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;border:1px solid var(--rim);border-radius:9px;background:transparent;padding:5px 11px;white-space:nowrap;font-size:13px;transition:background-color .12s}.wb button:hover:not(:disabled){background:var(--hover)}.wb button:disabled{opacity:.5;cursor:default}.wb button.primary{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);border-color:transparent;font-weight:550}.wb button.primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-fill);opacity:.86}.wb button.quiet{border-color:transparent;color:var(--sub);padding:4px 8px}.wb button.link{border:0;color:var(--accent);padding:3px 4px}.wb button.square{padding:4px;width:32px}.wb button[aria-pressed=true]{background:var(--hover);color:var(--ink);font-weight:600}.wb input,.wb textarea,.wb select{padding:7px 10px;min-height:34px;border:1px solid var(--rim);border-radius:9px;background:var(--dsw-alias-bg-base);max-width:100%}.wb input::placeholder,.wb textarea::placeholder{color:var(--sub)}.wb select{font-size:13px}.wb textarea{width:100%;resize:vertical}.wb label{display:grid;gap:6px;font-weight:550;font-size:13px}.wb label>*{font-weight:400}.wb :is(input,textarea):focus{border-color:var(--accent)}
    .wb .row{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.wb .between{justify-content:space-between}.wb .line{display:flex;align-items:center;gap:8px;min-width:0}.wb .grow{flex:1 1 0;min-width:0}.wb .stack{display:grid;gap:14px;min-width:0}.wb .stack>*{min-width:0}.wb .clip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;display:block}.wb .sub{color:var(--sub)}.wb .small{font-size:12px}.wb .pad{padding-block:10px}.wb .warn{color:var(--warn)}.wb .error,.wb [role=alert]{color:var(--red);font-size:13px}.wb .ok{color:var(--good)}.wb .right{justify-content:flex-end}.wb .dot,.wb-badge{height:7px;width:7px;border-radius:50%;flex:none;display:inline-block;background:var(--dsw-alias-state-error-primary)}.wb .mark{width:8px;height:8px;border-radius:50%;border:1.5px solid var(--sub);display:inline-block;flex:none}.wb .mark.active{border-color:var(--accent);background:var(--accent)}.wb .mark.done{background:var(--good);border-color:var(--good)}.wb .mark.blocked{border-radius:2px;background:var(--warn);border-color:var(--warn)}
    .wb.page{width:100%;height:100%;min-width:0;overflow:auto;container:board / inline-size;background:var(--dsw-alias-bg-base)}.wb .wrap{max-width:1190px;margin:0 auto;padding:28px clamp(24px,4cqw,48px) 64px}.wb .top{margin-bottom:24px}.wb .tabs{display:flex;align-items:center;gap:4px}.wb .tabs button{padding-inline:12px}.wb .quick{display:flex;gap:8px;align-items:center;border:1px solid var(--rim);border-radius:13px;padding:5px 6px 5px 14px;margin:0 0 22px}.wb .quick:focus-within{border-color:var(--accent)}.wb .quick input{border:0;background:transparent;padding:6px 0;font-size:15px;outline:none;flex:1;width:0}.wb .quick button{min-height:34px}.wb .split{display:grid;grid-template-columns:minmax(250px,32%) minmax(0,1fr);gap:clamp(22px,3cqw,40px);align-items:start}.wb .side{min-width:0}.wb .filters{display:flex;align-items:center;gap:3px;flex-wrap:wrap;margin:0 0 14px}.wb .filters button{font-size:12px;min-height:28px;padding:4px 8px}.wb .find{display:flex;gap:6px;align-items:center;padding:0 10px;color:var(--sub);border-radius:8px;border:1px solid var(--line);margin-bottom:12px}.wb .find input{flex:1;min-height:32px;border:0;background:transparent;padding:5px 0;outline:none;font-size:13px;color:var(--ink)}.wb .find:focus-within{border-color:var(--accent)}
    .wb button.item{display:block;text-align:start;width:100%;border-radius:12px;white-space:normal;padding:13px 14px 14px;margin:0 0 4px;border-color:transparent;position:relative}.wb button.item[aria-current=true]{background:var(--wash);border-color:var(--line)}.wb button.item[aria-current=true]:before{content:'';position:absolute;inset:15px auto 15px -1px;width:3px;background:var(--accent);border-radius:3px}.wb .item strong{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:15px;font-weight:600;line-height:1.5;margin-block:6px 3px}.wb .item .clip{font-size:13px;color:var(--sub)}.wb .data{min-width:0;padding:3px 0 6px;border-left:1px solid var(--line);padding-inline-start:clamp(22px,3cqw,40px)}.wb .data .back{display:none}.wb .heading{margin:6px 0 14px}.wb .tools{gap:6px}.wb .lead{font-size:15px;white-space:pre-line;line-height:1.75}.wb .section{margin-top:22px}.wb .section>h3,.wb .section>.row:first-child{margin-bottom:7px}.wb .meter{height:5px;background:var(--dsw-alias-bg-layer-2);border-radius:6px;overflow:hidden;margin-top:9px}.wb .meter span{display:block;height:100%;background:var(--good);border-radius:6px}.wb .check{display:flex;align-items:baseline;gap:9px;margin-top:5px}.wb .check>svg{align-self:flex-start;margin-top:4px}.wb .next{border-left:3px solid var(--accent);padding:10px 14px;background:color-mix(in srgb,var(--accent) 5%,transparent);border-radius:0 9px 9px 0}.wb .next h3{color:var(--accent)}.wb .part{border-top:1px solid var(--line);margin-top:18px;padding-top:14px}.wb .anchor{justify-content:flex-start;text-align:start;max-width:100%;white-space:normal}.wb details>summary{font-size:13px;color:var(--sub);padding:6px 0}.wb .log{position:relative;padding:10px 0 14px 18px;margin-left:5px;border-inline-start:1px solid var(--line)}.wb .log:before{content:'';position:absolute;left:-4px;top:16px;height:7px;width:7px;border-radius:50%;background:var(--rim)}.wb .log p{margin-top:4px;white-space:pre-wrap}.wb .empty{display:grid;justify-items:center;gap:10px;text-align:center;padding:clamp(36px,9cqw,110px) 16px;color:var(--sub);max-width:520px;margin:auto}.wb .empty h2{color:var(--ink);font-size:17px}.wb .empty>svg{color:var(--accent);margin-bottom:6px}.wb .empty p{max-width:360px;line-height:1.75}.wb .calendar{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin-bottom:20px}.wb .day{max-width:820px;margin:auto}.wb .review{border-top:1px solid var(--line);padding:21px 0}.wb .review h2{font-size:17px;margin-block:5px}.wb .review .section{margin-top:13px}.wb .review .section>h3{font-size:13px}.wb .badge{color:var(--red);font-size:12px}.wb progress{width:100%;height:4px;accent-color:var(--accent)}
    dialog.wb{width:min(460px,calc(100vw - 32px));max-height:calc(100dvh - 40px);overflow:auto;margin:auto;padding:22px;inset:0;border:1px solid var(--rim);border-radius:18px;background:var(--dsw-alias-bg-overlay);color:var(--ink)}dialog.wb::backdrop{background:color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent)}.wb .dialog-body{margin-top:16px}.wb .choices{max-height:35dvh;overflow:auto}.wb .choices>button{display:flex;width:100%;text-align:start;white-space:normal;justify-content:space-between;padding:9px;color:var(--ink)}.wb.composer{display:inline-flex;align-items:center;min-width:0}.wb.composer button{min-height:28px;height:28px;font-size:12px;max-width:140px;padding:3px 6px}.wb.composer button.on{color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,transparent)}.wb.prompt{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:4px 0;font-size:12px;min-width:0;max-width:100%}.wb.prompt button{max-width:100%;min-height:26px;font-size:12px;padding:2px 7px}.wb .nowrap{flex-wrap:nowrap}.wb .reload{margin-left:auto}
    @container board (max-width:750px){.wb .wrap{padding:20px 16px 44px}.wb .top{margin-bottom:18px}.wb .split{display:block}.wb .split.focused .side,.wb .split:not(.focused) .data{display:none}.wb .data{border:none;padding:0}.wb .data .back{display:inline-flex;margin:0 0 12px}.wb .quick{margin-bottom:16px}.wb h1{font-size:21px}.wb .tabs button{padding:5px 8px}.wb .item .clip{max-width:none}}
    @container board (max-width:430px){.wb .top{gap:12px}.wb .quick svg,.wb .local{display:none}.wb .quick input{font-size:14px}.wb .quick{padding-left:9px}.wb .quick button{padding-inline:9px}.wb .tools{gap:4px}.wb .tools button{font-size:12px;padding-inline:8px}.wb .wrap{padding-inline:12px}}
    .wb .detailsTitle:focus-visible{outline:2px solid var(--accent);outline-offset:4px}.wb.prompt>small{flex-basis:100%}
    @media(pointer:coarse){.wb:not(.composer) :is(input,textarea,select){font-size:16px}.wb:not(.composer) button{min-height:38px}.wb.composer button{min-width:36px;min-height:36px}}
    @media(prefers-reduced-motion:reduce){.wb button{transition:none}}
    `

    const paths = {
      board: 'M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8 M7 10l2 2 4-5 M7 17h9 M21 4.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
      check: 'm4 12 5 5 11-11', circle: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0', plus: 'M12 5v14M5 12h14',
      clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2', search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
      back: 'm15 5-7 7 7 7', forward: 'm9 5 7 7-7 7', close: 'M6 6l12 12M6 18 18 6',
      chat: 'M20 15a3 3 0 0 1-3 3H9l-5 3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z',
      refresh: 'M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 16-1l1 2M3 14l1 2a8.5 8.5 0 0 0 16-1',
      copy: 'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2m6-4H5a2 2 0 0 0-2 2v9',
    }
    const icon = (name, size = 16, className) => h('svg', { className, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: paths[name] }))
    const div = (className, ...children) => h('div', { className }, ...children)
    const small = (...children) => h('small', null, ...children)
    const btn = (text, onClick, className = 'quiet', props = {}) => h('button', { type: 'button', className, onClick, ...props }, text)
    const iconBtn = (name, label, fn, props) => btn(icon(name), fn, 'quiet square', { 'aria-label': label, title: label, ...props })
    const loading = t => h('progress', { 'aria-label': t('loading') })
    const mark = stage => h('span', { className: 'mark ' + stage, 'aria-hidden': true })
    const dot = () => h('span', { className: 'dot', 'aria-hidden': true })
    const clip = text => h('span', { className: 'clip', title: text }, text)
    const tag = id => `WB-${id}`
    const token = id => `[[${tag(id)}]]`
    const matches = (item, text) => `${tag(item.id)} ${item.title}`.toLowerCase().includes(text.toLowerCase().trim())
    const dayKey = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
    function offsetDay(key, n) {
      const d = new Date(key + 'T00:00:00')
      d.setDate(d.getDate() + n)
      return d
    }
    function stamp(at, full = false) {
      const d = new Date(at), date = full || dayKey(d) !== dayKey(new Date())
      const label = d.toLocaleString(undefined, { ...(date && { month: 'numeric', day: 'numeric' }), hour: '2-digit', minute: '2-digit', hour12: false })
      return h('time', { dateTime: d.toISOString(), title: d.toLocaleString() }, label)
    }

    // One small read shared by all slots. Poll only while a consumer is visible,
    // never run requests in parallel or auto-retry a write.
    function createPulse(call) {
      const listeners = new Set()
      let snapshot = {}, timer, request, again = false
      const publish = value => {
        if (JSON.stringify(snapshot) === JSON.stringify(value)) return
        snapshot = value
        for (const fn of listeners) fn()
      }
      async function refresh() {
        clearTimeout(timer)
        if (!listeners.size || document.hidden) return
        if (request) { again = true; return }
        const controller = request = new AbortController()
        try {
          const result = await call('pulse', {}, controller.signal)
          if (!controller.signal.aborted && !again) publish(result)
        } catch (error) {
          if (!controller.signal.aborted) publish({ ...snapshot, error: error.message })
        } finally {
          if (request === controller) {
            request = undefined
            if (listeners.size && !document.hidden) timer = setTimeout(refresh, again ? 0 : 6000)
            again = false
          }
        }
      }
      function stop() {
        document.removeEventListener('visibilitychange', refresh)
        clearTimeout(timer); request?.abort(); request = undefined; again = false
      }
      function subscribe(fn) {
        listeners.add(fn)
        if (listeners.size === 1) { document.addEventListener('visibilitychange', refresh); refresh() }
        return () => { listeners.delete(fn); if (!listeners.size) stop() }
      }
      return { refresh, stop, use: () => useSyncExternalStore(subscribe, () => snapshot) }
    }

    function useQuery(api, endpoint, params = {}, version = null) {
      const key = JSON.stringify([endpoint, params])
      const [state, set] = useState({})
      const [reload, change] = useState(0)
      useEffect(() => {
        if (!endpoint) return
        const cancel = new AbortController()
        api.call(endpoint, params, cancel.signal).then(value => {
          if (!cancel.signal.aborted) set({ key, value })
        }, err => { if (!cancel.signal.aborted) set({ key, error: err.message }) })
        return () => cancel.abort()
      }, [key, version, reload])
      return { ...(state.key === key && state), retry: () => change(v => v + 1) }
    }
    function useAction(api) {
      const [busy, setBusy] = useState(false), [error, setError] = useState('')
      const lock = useRef(false)
      async function run(method, body, success) {
        if (lock.current) return
        lock.current = true; setBusy(true); setError('')
        try {
          const result = await api.call(method, body)
          api.pulse.refresh()
          success?.(result)
        } catch (e) { setError(e.message); api.pulse.refresh() }
        finally { setBusy(false); lock.current = false }
      }
      return { busy, run, error, setError }
    }
    function alert(t, error, retry) {
      if (!error) return null
      return h('div', { className: 'row pad', role: 'alert' }, t(error), retry && btn(t('retry'), retry))
    }

    function Modal({ api, title, close, busy, children }) {
      const ref = useRef(null), label = useId()
      useEffect(() => {
        const dialog = ref.current
        dialog.showModal()
        dialog.querySelector('[data-focus]')?.focus()
        return () => dialog.close()
      }, [])
      return h('dialog', { ref, className: 'wb', 'aria-labelledby': label,
        onClick: e => e.stopPropagation(), onKeyDown: e => e.stopPropagation(),
        onCancel: e => { e.preventDefault(); if (!busy) close() } },
        h('style', null, css),
        div('line', h('h2', { className: 'grow', id: label }, title), iconBtn('close', api.t('close'), close, { disabled: busy })),
        div('dialog-body', children))
    }

    function Edit({ api, dialog, close, live, refresh }) {
      const { t } = api, { kind, item, chat } = dialog
      const [base, setBase] = useState(item), [title, setTitle] = useState(item.title)
      const [note, setNote] = useState(''), [next, setNext] = useState(item.next)
      const action = useAction(api)
      const rename = kind === 'edit', update = kind === 'update', unlink = kind === 'unlink'
      const label = rename ? 'rename' : update ? 'update' : unlink ? 'unlink' : 'finishConfirm'
      const confirm = unlink ? 'unlink' : kind === 'stage' ? 'complete' : 'save'
      const disabled = action.busy || (rename && (!title.trim() || title.trim() === base.title)) ||
        (update && !note.trim() && next.trim() === base.next)
      function submit(e) {
        e.preventDefault(); e.stopPropagation()
        if (disabled) return
        const args = rename ? { title } : update ? { note, ...(base.next !== next.trim() && { next }) } :
          unlink ? { session: chat.session } : { stage: 'done' }
        action.run(kind, { ...args, id: base.id, version: base.version }, () => { refresh(); close(true) })
      }
      const newer = live && live.id === base.id && live.version !== base.version
      return h(Modal, { api, title: t(label), close: () => close(false), busy: action.busy },
        h('form', { className: 'stack', onSubmit: submit }, small(tag(item.id), ' · ', item.title),
          rename && h('label', null, t('name'), h('input', { required: true, 'data-focus': true, value: title, maxLength: 140, onChange: e => setTitle(e.target.value) })),
          update && h('label', null, t('note'), h('textarea', { rows: 4, 'data-focus': true, maxLength: 1200, value: note, placeholder: t('noteHint'), onChange: e => setNote(e.target.value) })),
          update && h('label', null, t('next'), h('textarea', { rows: 2, maxLength: 600, value: next, placeholder: t('nextHint'), onChange: e => setNext(e.target.value) })),
          unlink && h('p', null, chat.label, ' · ', t('unlinkConfirm')),
          kind === 'stage' && h('p', null, t('finishBody')),
          alert(t, action.error, action.error === 'conflict' && !newer ? refresh : null),
          newer && !unlink && div('stack', small(t('theirs'), ' · ', live.title, ' · ', t(live.stage), ' · ', t('next'), ': ', live.next || t('none')),
            btn(t('checkNew'), () => { if (next === base.next) setNext(live.next); setBase(live); action.setError('') }, '')),
          div('row right', btn(t('cancel'), () => close(false), 'quiet', { disabled: action.busy }),
            h('button', { className: 'primary', type: 'submit', disabled: !!disabled }, t(confirm)))))
    }

    const autoVia = via => ['number', 'title'].includes(via)
    function entryName(t, kind, data) {
      if (kind === 'link' && autoVia(data.via)) return t('automatic') + ' · ' + t(data.via === 'title' ? 'titleMatch' : 'number')
      if (kind === 'plan') return data.total ? `${t('plan')} · ${data.finished}/${data.total}` : t('cleared')
      if (kind === 'halt') return t('halt') + ' · ' + t(data.reason === 'max-tokens' ? 'limit' : data.reason)
      if (kind === 'stage') return `${t('changed')} · ${t(data.stage)}`
      return t(({ create: 'createdItem', rename: 'changedName', link: 'linked', unlink: 'unlinked', note: 'amended', reply: 'reply' })[kind])
    }
    function headline(t, last) {
      if (!last) return ''
      if (!last.text && last.kind === 'note') return t('nextChanged')
      return last.text || (last.step ? `${last.step} · ${last.finished}/${last.total}` : entryName(t, last.kind, last))
    }
    function stepRow(text, state, key) {
      const [symbol, color] = state === 'completed' ? ['check', 'ok'] : state === 'in_progress' ? ['clock', 'sub'] : ['circle', 'sub']
      return h('div', { className: 'check', key }, icon(symbol, 14, color), h('span', null, text))
    }
    function listBlock(label, rows, state, style = '') {
      return rows.length > 0 && div('section ' + style, h('h3', null, label), rows.map((s, i) => stepRow(s, state, i)))
    }
    function Summary({ api, item, day = false }) {
      const { t } = api, { digest: d, next } = item, last = d.latest
      const visible = item.stage !== 'done'
      return h(Fragment, null,
        last && div('section', div('row between', h('h3', null, t('note')), small(stamp(last.at), last.kind === 'reply' && ` · ${t('reply')}`)),
          h('p', { className: 'lead' }, headline(t, last)), last.label && small(t('from'), ' · ', last.label)),
        !last && day && item.change && small(entryName(t, item.change.kind, item.change)),
        !last && !day && !next && visible && div('section', h('h3', null, t('fresh')), h('p', { className: 'sub' }, t('freshHint'))),
        d.total > 0 && div('section', div('row between', h('h3', null, t(day ? 'daySteps' : 'step')), small(`${d.finished} / ${d.total} · ${t('done')}`)),
          h('div', { className: 'meter', role: 'progressbar', 'aria-label': t('step'), 'aria-valuenow': d.finished, 'aria-valuemin': 0, 'aria-valuemax': d.total },
            h('span', { style: { width: `${100 * d.finished / d.total}%` } }))),
        d.conflictCount > 0 && div('section', h('h3', { className: 'warn' }, `${t('conditions')} · ${d.conflictCount}`), small(t('conflictHint')),
          d.conflicts.map((line, i) => stepRow(line, 'pending', i)),
          !day && visible && h(Fold, { title: `${t('checkSources')} · ${d.conflictCount}` },
            h(Conflicts, { api, id: item.id, version: item.version }))),
        visible && listBlock(t('doing'), d.doing, 'in_progress'),
        listBlock(t(day ? 'onDay' : 'done'), d.done, 'completed'),
        visible && listBlock(t('next'), [...(next ? [next] : []), ...d.pending].slice(0, 4), 'pending', 'next'),
        d.more > 0 && visible && small(`+${d.more} · ${t('more')}`))
    }

    function openChat(api, chat, fail) {
      return btn(h(Fragment, null, icon('chat', 15), clip(chat.label)), async () => {
        try { await api.open(chat.session) } catch { fail('linkFail') }
      }, 'link anchor', { title: `${api.t('viewSession')} · ${chat.label}` })
    }
    function History({ api, id, version, range }) {
      const { t } = api
      const [before, setBefore] = useState(undefined), [error, setError] = useState('')
      const { value, error: failed, retry } = useQuery(api, 'history', { id, ...range, before }, version)
      if (failed) return alert(t, failed, retry)
      if (!value) return loading(t)
      return div('pad', alert(t, error), before && btn(t('newest'), () => setBefore(undefined)),
        value.rows.map(({ id, at, data, kind, session, label }) => h('article', { key: id, className: 'log' },
          div('row between', h('h3', null, entryName(t, kind, data)), small(stamp(at, true))),
          (data.text || data.title) && h('p', null, data.text || data.title),
          data.next && h('p', null, t('next'), ' · ', data.next),
          kind === 'plan' && h(Fragment, null, listBlock(t('done'), data.done, 'completed'), listBlock(t('doing'), data.doing, 'in_progress'), listBlock(t('pending'), data.pending, 'pending')),
          session && openChat(api, { session, label }, setError))),
        value.before && btn(t('earlier'), () => setBefore(value.before), ''))
    }
    function Conflicts({ api, id, version }) {
      const { t } = api, [failure, setFailure] = useState('')
      const { value, error, retry } = useQuery(api, 'conflicts', { id }, version)
      if (error) return alert(t, error, retry)
      if (!value) return loading(t)
      return div('pad', alert(t, failure), value.map(row => h('section', { key: row.content, className: 'pad' },
        h('h3', null, row.content), row.sources.map((s, i) => h('div', { key: i, className: 'row' },
          small(t(s.status === 'completed' ? 'done' : s.status === 'pending' ? 'pending' : 'doing')),
          openChat(api, s, setFailure))))))
    }
    function Steps({ api, id, version }) {
      const { t } = api
      const { value, error, retry } = useQuery(api, 'steps', { id }, version)
      if (error) return alert(t, error, retry)
      if (!value) return loading(t)
      return value.map(chat => h('section', { key: chat.session, className: 'pad' },
        h('h3', null, chat.label), !chat.todos.length && small(t('noStep')),
        chat.todos.map((s, i) => h('div', { className: 'line', key: i },
          small(t(s.status === 'completed' ? 'done' : s.status === 'pending' ? 'pending' : 'doing')),
          stepRow(s.content, s.status, i)))))
    }
    function Fold({ title, children }) {
      const [open, setOpen] = useState(false)
      return h('details', { className: 'part', onToggle: e => setOpen(e.currentTarget.open) }, h('summary', null, title), open && children)
    }

    function Detail({ api, item, back, refresh, edit, marked }) {
      const { t } = api, { id, stage, version, links } = item
      const action = useAction(api), [notice, setNotice] = useState('')
      const done = stage === 'done'
      function change(stage) {
        if (stage === 'done') return edit({ kind: 'stage', item })
        action.run('stage', { id, stage, version }, () => { setNotice(t('saved')); refresh() })
      }
      async function copy() {
        try { await navigator.clipboard.writeText(token(id)); setNotice(t('copied')) }
        catch { setNotice(`${t('noCopy')} ${token(id)}`) }
      }
      return h('article', { className: 'data' },
        btn(h(Fragment, null, icon('back'), t('back')), back, 'back quiet'),
        div('row between', div('line', small(tag(id)), !done && iconBtn('copy', t('copy'), copy), small('· ', stamp(item.updated))),
          item.unread > 0 && btn(h(Fragment, null, dot(), t('mark')), () => action.run('read', { id, through: version }, () => { marked(id); refresh() }), 'quiet', { disabled: action.busy })),
        h('h2', { className: 'heading detailsTitle', tabIndex: -1 }, item.title),
        div('row tools', !done && h('select', { 'aria-label': t('status'), value: stage, disabled: action.busy, onChange: e => change(e.target.value) },
          ['todo', 'active', 'blocked'].map(s => h('option', { key: s, value: s }, t(s)))),
          !done && btn(t('update'), () => edit({ kind: 'update', item }), 'primary'),
          done && div('line ok', icon('check'), t('done')),
          btn(t(done ? 'reopen' : 'complete'), () => change(done ? 'active' : 'done'), '', { disabled: action.busy }),
          btn(t('rename'), () => edit({ kind: 'edit', item }))),
        alert(t, action.error, refresh), h('div', { role: 'status', className: 'small ok' }, notice),
        h(Summary, { api, item }),
        !done && div('part', h('h3', null, `${t('sessions')} · ${links.length}`),
          !links.length && h('p', { className: 'sub pad' }, t('linkHint')),
          links.map(chat => h('div', { className: 'row between', key: chat.session },
            div('line grow', openChat(api, chat, action.setError), autoVia(chat.via) && small(t('automatic'))),
            btn(t('unlink'), () => edit({ kind: 'unlink', item, chat }), 'quiet small')))),
        links.length > 0 && h(Fold, { title: t('expand') }, h(Steps, { api, id, version })),
        h(Fold, { title: t('history') }, h(History, { api, id, version })))
    }

    function Empty({ title, children }) {
      return div('empty', icon('board', 38), h('h2', null, title), children)
    }

    function Day({ api, date, setDate, open, version }) {
      const { t } = api
      const today = dayKey(new Date())
      const range = { from: +offsetDay(date, 0), to: +offsetDay(date, 1) }
      const { value, error, retry } = useQuery(api, 'day', range, version)
      return div('day',
        div('calendar', iconBtn('back', t('previous'), () => setDate(dayKey(offsetDay(date, -1))), { disabled: date <= '1970-01-02' }),
          h('input', { type: 'date', 'aria-label': t('date'), value: date, min: '1970-01-02', max: today,
            onChange: e => { if (e.target.value && e.target.validity.valid) setDate(e.target.value) } }),
          iconBtn('forward', t('later'), () => setDate(dayKey(offsetDay(date, 1))), { disabled: date >= today }),
          btn(t('today'), () => setDate(today), '', { disabled: date === today })),
        alert(t, error, retry), !value && !error && loading(t),
        value?.length === 0 && h(Empty, { title: t('noDay') }),
        value?.map(row => h('article', { key: `${date}:${row.id}`, className: 'review' },
          div('row between', small(`${tag(row.id)} · `, stamp(row.at), ` · ${row.total} ${t('recorded')}`),
            btn(h(Fragment, null, t('details'), icon('forward', 14)), () => open(row.id), 'link')),
          h('h2', null, row.title), row.stage && small(`${t('changed')} · ${t(row.stage)}`),
          h(Summary, { api, item: row, day: true }),
          h(Fold, { title: t('history') }, h(History, { api, id: row.id, version, range })))))
    }

    function Search({ t, value, change }) {
      return div('find', icon('search', 15), h('input', { type: 'search', 'aria-label': t('search'), placeholder: t('search'), value, maxLength: 150, onChange: e => change(e.target.value) }))
    }
    function List({ api, rows, filter, setFilter, query, setQuery, selected, choose }) {
      const { t } = api
      return h('aside', { className: 'side', 'aria-label': t('items') },
        h('div', { className: 'filters', role: 'group', 'aria-label': t('filter') },
          ['open', 'unread', 'done', 'all'].map(key => btn(t(key), () => setFilter(key), 'quiet', { key, 'aria-pressed': key === filter }))),
        h(Search, { t, value: query, change: setQuery }),
        !rows.length && h('p', { className: 'sub pad' }, t(filter === 'unread' && !query ? 'noNews' : 'filtered')),
        rows.map(row => {
          const { latest, conflictCount, doing } = row.digest
          const preview = conflictCount ? t('conditions') : headline(t, latest) || row.next || doing[0] || t('fresh')
          return btn(h(Fragment, null,
            div('line small sub', mark(row.stage), t(row.stage), small('· ', tag(row.id)), div('grow'), stamp(row.updated),
              row.unread > 0 && h('span', { className: 'dot', role: 'img', 'aria-label': t('unread') })),
            h('strong', null, row.title), clip(preview)), () => choose(row.id), 'item', { key: row.id, 'data-item': row.id, 'aria-current': row.id === selected })
        }))
    }

    function Page({ api }) {
      const { t } = api, pulse = api.pulse.use()
      const [tab, setTab] = useState('items'), [date, setDate] = useState(() => dayKey(new Date()))
      const [filter, filterBy] = useState('open'), [query, search] = useState('')
      const [title, setTitle] = useState(''), [selected, select] = useState(null), [focus, setFocus] = useState(false)
      const [dialog, edit] = useState(null), [notice, setNotice] = useState('')
      const [revision, refresh] = useState(0), root = useRef(null), input = useRef(null)
      const action = useAction(api)
      const version = `${pulse.version}:${pulse.receipts}:${pulse.suggestions}:${revision}`
      const board = useQuery(api, tab === 'items' ? 'board' : null, {}, version)
      const rows = board.value || []
      const shown = rows.filter(row => (filter === 'all' || (filter === 'open' ? row.stage !== 'done' : filter === 'unread' ? row.unread > 0 : row.stage === filter)) && matches(row, query))
      // Pin the default once. A new unread update may reorder the list but
      // must not silently replace the detail pane or the target of an action.
      const active = selected === null ? shown[0] : shown.find(row => row.id === selected)
      const focusTarget = useRef(null)
      useEffect(() => {
        if (selected === null && active) select(active.id)
        if (!root.current || root.current.clientWidth > 750 || !focusTarget.current) return
        const el = root.current.querySelector(focusTarget.current)
        if (el && el.getClientRects().length) { el.focus(); focusTarget.current = null }
      }, [selected, active?.id, focus, board.value])
      function reload() { refresh(n => n + 1); api.pulse.refresh() }
      function reset() { focusTarget.current = null; select(null); setFocus(false); setNotice('') }
      function choose(id) {
        select(id); setFocus(true); setNotice('')
        if (root.current?.clientWidth <= 750) { root.current.scrollTop = 0; focusTarget.current = '.detailsTitle' }
      }
      function back() { focusTarget.current = `[data-item="${selected}"]`; setFocus(false) }
      function switchTo(tab) { reset(); setTab(tab); if (root.current) root.current.scrollTop = 0 }
      function submit(e) {
        e.preventDefault()
        if (!title.trim()) { input.current?.focus(); return }
        action.run('create', { title }, ({ id }) => {
          setTitle(''); search(''); filterBy('open'); choose(id); setNotice(`${t('created')} · ${tag(id)}`); reload()
        })
      }
      return h('div', { className: 'wb page', ref: root }, h('style', null, css), div('wrap',
        div('row top between', div('line', h('h1', null, t('title')), small(t('local'))),
          div('tabs', ['items', 'daily'].map(name => btn(h(Fragment, null, t(name), name === 'items' && pulse.unread > 0 && h('span', { className: 'badge' }, pulse.unread)),
            () => switchTo(name), 'quiet', { key: name, 'aria-pressed': tab === name })), iconBtn('refresh', t('reload'), reload))),
        pulse.warning && h('div', { role: 'alert', className: 'pad' }, t('warning')),
        alert(t, pulse.error, reload),
        tab === 'daily' ? h(Day, { api, date, setDate, version, open: id => { switchTo('items'); filterBy('all'); search(''); choose(id); reload() } }) :
          h(Fragment, null,
            h('form', { className: 'quick', onSubmit: submit }, icon('plus', 19, 'sub'),
              h('input', { ref: input, 'aria-label': t('name'), maxLength: 140, value: title, placeholder: t('quick'), disabled: action.busy, onChange: e => setTitle(e.target.value) }),
              h('button', { type: 'submit', className: 'primary', disabled: action.busy || !title.trim() }, t('add'))),
            h('div', { role: 'status', className: 'small ok' }, notice), alert(t, action.error), alert(t, board.error, board.retry),
            !board.value && !board.error && loading(t),
            board.value && !rows.length && h(Empty, { title: t('empty') }, h('p', null, t('emptyHint')), h('p', null, t('linkHint'))),
            rows.length > 0 && div('split' + (focus && active ? ' focused' : ''),
              h(List, { api, rows: shown, filter, setFilter: x => { reset(); filterBy(x) }, query, setQuery: x => { reset(); search(x) }, selected: active?.id, choose }),
              active ? h(Detail, { api, item: active, key: active.id, back, edit, refresh: reload,
                marked: id => setNotice(`${tag(id)} · ${t('marked')}`) }) : shown.length > 0 && div('data sub', t('chooseDetail'))),
            dialog && h(Edit, { api, dialog, live: rows.find(r => r.id === dialog.item.id), refresh: reload,
              close: saved => { edit(null); if (saved) { setNotice(t('saved')); if (dialog.kind === 'stage') setFocus(false) } } }))))
    }

    function Suggestions({ api, session, suggestion, close }) {
      const { t } = api, action = useAction(api)
      function review(id) { action.run('review', { session, id, rev: suggestion.rev }, close) }
      return h('div', { className: 'wb prompt', role: 'group', 'aria-label': t('choose') }, h('style', null, css),
        h('span', { role: 'status' }, t(suggestion.switching ? 'askSwitch' : 'ask')),
        suggestion.items.map(row => btn(clip(`${tag(row.id)} · ${row.title}`), () => review(row.id), '', { key: row.id, disabled: action.busy, title: t('adopt') })),
        btn(t(suggestion.switching ? 'keep' : 'no'), () => review(null), 'quiet', { disabled: action.busy }),
        small(t('include')), alert(t, action.error))
    }

    function Chooser({ api, session, linked, close, reload }) {
      const { t } = api
      const action = useAction(api), [title, setTitle] = useState(''), [query, search] = useState('')
      const [unlink, confirm] = useState(false)
      const options = useQuery(api, 'options')
      const { item, via, suggestion } = linked
      const others = options.value?.filter(row => row.id !== item?.id && !suggestion?.items.some(s => s.id === row.id))
      const rows = others?.filter(row => matches(row, query))
      function run(method, payload) {
        action.run(method, { session, expected: item?.id ?? null, ...payload }, () => { reload(); close() })
      }
      return h(Modal, { api, title: t('choose'), close, busy: action.busy }, div('stack',
        item && div('stack', small(t(autoVia(via) ? 'automatic' : 'linkedHere')),
          div('row between', h('strong', { className: 'grow' }, `${tag(item.id)} · ${item.title}`),
            btn(t('unlink'), () => confirm(true), 'quiet', { disabled: action.busy || unlink })),
          unlink && div('row', small(t('unlinkConfirm')), btn(t('cancel'), () => confirm(false)), btn(t('unlink'), () => run('unlink', { id: item.id }), '', { disabled: action.busy }))),
        suggestion && h(Suggestions, { api, session, suggestion, close: () => { reload(); close() } }),
        !suggestion && !item && small(t('first')),
        h('form', { className: 'line', onSubmit: e => { e.preventDefault(); e.stopPropagation(); if (title.trim()) run('create', { title }) } },
          h('input', { className: 'grow', 'data-focus': true, value: title, placeholder: t('name'), 'aria-label': t('name'), maxLength: 140, onChange: e => setTitle(e.target.value) }),
          h('button', { className: 'primary', type: 'submit', disabled: !title.trim() || action.busy }, t('start'))),
        alert(t, action.error, () => { reload(); options.retry() }), alert(t, options.error, options.retry),
        !options.value && !options.error && loading(t),
        others?.length > 0 && div('',
          h(Search, { t, value: query, change: search }),
          div('choices', rows.map(row => btn(h(Fragment, null, div('grow', small(tag(row.id), ' · ', t(row.stage)), h('div', null, row.title)), small(t(item ? 'switch' : 'link'))),
            () => run('link', { id: row.id }), 'quiet', { key: row.id, disabled: action.busy })), !rows.length && small(t('filtered')))),
        small(t('linkInfo'))))
    }

    function InChat({ api, session, Portal, prompt }) {
      const { t } = api, pulse = api.pulse.use()
      const [open, show] = useState(false)
      const { value, error, retry } = useQuery(api, 'linked', { session }, `${pulse.version}:${pulse.suggestions}`)
      if (error === 'forbidden') return null
      const { item, via, suggestion } = value || {}
      if (prompt) return suggestion ? h(Suggestions, { api, session, suggestion, close: retry }) : null
      const hint = item ? `${t(autoVia(via) ? 'autoHint' : 'linkedHere')} · ${item.title}` : t('choose')
      return h('span', { className: 'wb composer' }, h('style', null, css),
        btn(h(Fragment, null, icon('board', 17), item && clip(`${tag(item.id)} · ${item.title}`), suggestion && dot()), () => show(true),
          'quiet' + (item ? ' on' : ''), { 'aria-label': hint, title: hint, 'aria-haspopup': 'dialog' }),
        open && h(Portal, null, value ? h(Chooser, { api, linked: value, session, close: () => show(false), reload: retry }) :
          h(Modal, { api, title: t('choose'), close: () => show(false) }, error ? alert(t, error, retry) : loading(t))))
    }

    function inChat(api, prompt) {
      return function Composer({ sessionId, useSession, useDocumentPortal, useAccess }) {
        const child = useSession(s => !!s.subagent), canPrompt = useAccess('session/prompt'), Portal = useDocumentPortal()
        return sessionId && !child && canPrompt ? h(InChat, { api, session: sessionId, key: sessionId, Portal, prompt }) : null
      }
    }

    function apply(ctx) {
      const dict = n => Object.fromEntries(Object.entries(strings).map(([key, value]) => [key, value[n]]))
      ctx.effect(() => ctx.locale.register(id, { zh: dict(0), en: dict(1) }), 'workboard: locale')
      const t = ctx.locale.bind(id)
      async function call(endpoint, args, signal) {
        const deadline = AbortSignal.timeout(8000)
        let result
        try { result = await ctx.connection.rpc.call('/workboard', endpoint, args, signal ? AbortSignal.any([signal, deadline]) : deadline) }
        catch (error) { if (signal?.aborted) throw error; throw new Error('offline') }
        if (result?.ok !== true) {
          const code = result?.error?.message
          throw new Error(Object.hasOwn(strings, code) ? code : 'storage')
        }
        return result.value
      }
      const pulse = createPulse(call)
      ctx.effect(() => () => pulse.stop(), 'workboard: freshness')
      const api = { t, call, pulse, open: sid => ctx.uiWorkspace.openSession(sid) }
      const register = (name, options, component) => ctx.slots.inject(name, () => ctx.slots.register({ name, locale: id, ...options }, component))
      register('sidebar.panellist', { id, order: 8, label: () => t('title') }, ({ size = 18 }) => icon('board', size))
      register('sidebar.panellist.trailing', { id }, function Badge({ wide }) {
        const { unread } = pulse.use()
        if (!unread) return null
        return h('span', { title: `${t('unread')} · ${unread}`, style: { display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--dsw-alias-state-error-primary)', fontSize: 12 } },
          h('span', { 'aria-hidden': true, style: { width: 7, height: 7, borderRadius: '50%', background: 'currentColor' } }),
          h('span', { style: wide ? undefined : { width: 1, height: 1, overflow: 'hidden', position: 'absolute' } }, `${unread} ${t('unread')}`))
      })
      register('main', { key: id, inject: () => ({ api }) }, Page)
      register('conversation.input.left', { id, order: 25 }, inChat(api, false))
      register('conversation.composer.dock', { id, order: -10 }, inChat(api, true))
      ctx.inject(['inputTriggers'], scope => {
        const name = 'Workboard'
        scope.effect(() => scope.inputTriggers.registerSource({
          trigger: '@', name, order: 35,
          async candidates(_, { query, quoted, signal }) {
            if (quoted || signal.aborted) return []
            try {
              const options = await call('options', {}, signal)
              return options.filter(row => matches(row, query)).slice(0, 8).map(row => ({
                name: `${tag(row.id)} · ${row.title}`, description: `${t('title')} · ${t(row.stage)}`, value: String(row.id),
              }))
            } catch { return [] /* A failed optional source must not hide other @ sources. */ }
          },
          onPick({ candidate }) {
            return { insert: { source: name, ref: candidate.value, label: candidate.name, clipboardText: token(candidate.value) } }
          },
          codec: {
            clipboardText: ref => token(ref),
            async serialize(ref, signal) {
              try { return await call('reference', { id: Number(ref) }, signal) }
              catch (error) { signal.throwIfAborted(); throw new Error(t(error.message)) }
            },
          },
        }), 'workboard: mention')
      })
    }
    return { inject: ['slots', 'connection', 'locale', 'uiWorkspace'], apply }
  },
})
