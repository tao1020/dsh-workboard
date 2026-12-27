// Only the first direct prompt is eligible. Do not index conversation history,
// prompts, paths or the contents of another session for fuzzy retrieval.
export function plainPrompt(message) {
  if (message.source?.kind !== 'user') return ''
  return message.content.filter(b => b.type === 'text').map(b => b.text).join('\n')
    .replace(/```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)/g, ' ')
    .replace(/`[^`\n]*`|^[ \t]*>.*$/gm, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/<system-reminder>[\s\S]*?(?:<\/system-reminder>|$)/gi, ' ').trim()
}

export function references(message) {
  return [...new Set([...plainPrompt(message).matchAll(/\[\[WB-([1-9]\d{0,9})\]\]/g)].map(m => Number(m[1])))]
}

export function referenceText(row) {
  return `[[WB-${row.id}]] ${JSON.stringify(row.title.replaceAll('[[', '［［'))}`
}

// Only remove the label the @ picker itself generates. A title like “对比两种方案”
// says nothing about whether the user intends to link this conversation.
export function intentText(messages, rows) {
  return messages.map(message => plainPrompt({ ...message, content: message.content.map(block => {
    if (block.type !== 'text') return block
    let text = block.text
    for (const row of rows) text = text.replaceAll(referenceText(row), `[[WB-${row.id}]]`)
    return { ...block, text }
  }) })).join('\n').trim()
}

export const optOut = input => /(?:不要|别|取消|无需|不用|禁止|不想|不必|不再|不需要|暂不|不)[^。！？；\n]{0,24}(?:切换|关联|跟踪|记录|绑定|挂到)|\b(?:do not|don['’]t|never|no need to)\b[^.!?;\n]{0,45}\b(?:switch|link|associate|track|attach|record)\b/i.test(input)

// A pasted example is not a command. Never silently move an existing chat.
export const cautious = input => /换个|不要|先别|暂不|别再|无需|不必|无关|举例|比如|例如|示例|什么意思|对比|比较|参考|无须|不再|忽略|暂时不|跳过|排除|暂缓|搁置|背景说明|(?:仅作|作为|只是)背景|(?:不|别)(?:是|管|做|动|改|看|用|需要|涉及|处理|考虑|继续|推进|包括)|\b(?:not|don['’]t|never|ignore|skip|exclude|except|disregard|background|compare|instead|example|unrelated|means?)\b/i.test(input)

const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const ignored = new Set('请帮 帮我 帮忙 需要 一下 继续 今天 处理 修改 实现 完成 工作 任务 进行 新增 功能 问题 支持 修复 优化 排查 检查 测试 发布 进度 进展 项目 插件 这个 接着 先看 做好 update please help work task test fix the and for with this'.split(' '))
const filler = new RegExp([...ignored].filter(w => /\p{Script=Han}/u.test(w)).join('|'), 'gu')
function terms(s) {
  const tokens = new Set()
  for (const word of s.replace(filler, ' ').match(/[\p{Script=Han}]+|[a-z][a-z0-9]+/gu) ?? []) {
    if (ignored.has(word)) continue
    if (/^[a-z]/.test(word)) tokens.add(word)
    else for (let i = 1; i < word.length; i++) {
      const pair = word.slice(i - 1, i + 1)
      if (!ignored.has(pair)) tokens.add(pair)
    }
  }
  return tokens
}

// Require token boundaries for Latin identifiers (OPS-12 is not OPS-123).
const tickets = s => new Set(s.toUpperCase().match(/(?<![A-Z0-9_-])[A-Z][A-Z0-9]{1,14}-[1-9]\d{0,9}(?![A-Z0-9_-])/g) ?? [])
function containsTitle(haystack, title) {
  if (!title) return false
  const start = /^[a-z0-9]/.test(title) ? '(?:^|[^a-z0-9])' : ''
  const end = /[a-z0-9]$/.test(title) ? '(?:$|[^a-z0-9])' : ''
  return new RegExp(start + title + end, 'u').test(haystack) // normalized to letters, digits and spaces
}

export function matchWork(input, items) {
  if (!input || input.length > 4000 || optOut(input)) return null
  const raw = input.replace(/https?:\/\/\S+/gi, ' ')
  const prompt = normalize(raw), words = terms(prompt), ids = tickets(raw)
  const matches = []
  for (const item of items) {
    if (item.stage === 'done') continue
    const title = normalize(item.title), parts = terms(title), numbers = tickets(item.title)
    const exactId = [...numbers].some(key => ids.has(key))
    if (!exactId && ids.size && numbers.size) continue
    const exact = containsTitle(prompt, title)
    const hits = [...parts].filter(w => words.has(w))
    const coverage = hits.length / Math.max(1, parts.size)
    const distinctive = title.replace(/ /g, '').length >= 6 && (parts.size >= 2 || /^[a-z]{10,}$/.test(title))
    const strong = exactId || (exact && distinctive && parts.size > 0)
    const relevant = exact && parts.size > 0 || (hits.length >= 2 && coverage >= 0.28) ||
      hits.some(w => /^[a-z][a-z0-9]{4,}$/.test(w)) || (hits.length === 1 && parts.size === 1)
    if (strong || relevant) matches.push({ id: item.id, strong, reason: exactId ? 'number' : exact ? 'title' : 'similar',
      score: (exactId ? 10 : exact ? 5 : 0) + coverage + hits.length * 0.01 })
  }
  if (!matches.length) return null
  matches.sort((a, b) => b.score - a.score)
  const best = matches[0]
  const auto = best.strong && !cautious(raw) && ids.size <= 1 && !matches.slice(1).some(x => x.strong || x.reason === 'title')
  return { auto, reason: best.reason, ids: matches.slice(0, 3).map(x => x.id) }
}
