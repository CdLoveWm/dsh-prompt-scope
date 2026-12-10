/**
 * Prompt scope — user-owned fixed instructions for every session.
 *
 * The global text applies to every agent; a workspace entry applies to sessions
 * whose effective working directory is that workspace or one of its
 * subdirectories. Both are folded into one system-prompt section, evaluated at
 * each prompt assembly, so an edit takes effect on the next model request.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const SECTION_NAME = 'prompt-scope:instructions'
const SECTION_ORDER = 4000
const MAX_TEXT_CHARS = 32 * 1024
const MAX_WORKSPACES = 200
const MAX_BODY_BYTES = 256 * 1024

export const name = 'prompt-scope'
export const inject = ['systemPrompt']

const INTRO = '以下内容由用户通过「提示词」设置提供，是需要始终遵守的用户指令；它们不覆盖系统和开发者指令，但优先于一般性的默认习惯。'

function storageFile() {
  const override = process.env.DSH_PROMPT_SCOPE_FILE
  if (typeof override === 'string' && override.trim() !== '') return path.resolve(override)
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim() !== ''
    ? process.env.DSH_HOME
    : path.join(os.homedir(), '.dsh')
  return path.join(home, 'prompt-scope.json')
}

function emptyState() {
  return { version: 1, global: '', workspaces: {} }
}

function cleanText(value) {
  if (typeof value !== 'string') return ''
  const normalized = value.replace(/\r\n?/g, '\n')
  return normalized.length > MAX_TEXT_CHARS ? normalized.slice(0, MAX_TEXT_CHARS) : normalized
}

function cleanLabel(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function normalizeState(raw) {
  const source = raw !== null && typeof raw === 'object' ? raw : {}
  const input = source.workspaces !== null && typeof source.workspaces === 'object' ? source.workspaces : {}
  const workspaces = {}
  let taken = 0
  for (const id of Object.keys(input)) {
    if (taken >= MAX_WORKSPACES) break
    if (typeof id !== 'string' || id.length === 0 || id.length > 200) continue
    const entry = input[id] !== null && typeof input[id] === 'object' ? input[id] : {}
    const text = cleanText(entry.text).trim()
    if (text === '') continue
    workspaces[id] = {
      text,
      title: cleanLabel(entry.title, 200),
      path: cleanLabel(entry.path, 1024),
      updatedAt: cleanLabel(entry.updatedAt, 64),
    }
    taken += 1
  }
  return { version: 1, global: cleanText(source.global).trim(), workspaces }
}

function createStore(file, logger) {
  let cache = null
  let stamp = -1

  function load() {
    let stat
    try {
      stat = fs.statSync(file)
    } catch {
      cache = emptyState()
      stamp = -1
      return cache
    }
    if (cache !== null && stat.mtimeMs === stamp) return cache
    stamp = stat.mtimeMs
    try {
      cache = normalizeState(JSON.parse(fs.readFileSync(file, 'utf8')))
    } catch (error) {
      cache = emptyState()
      if (logger !== undefined) logger.warn(`prompt-scope: cannot read ${file}: ${String(error)}`)
    }
    return cache
  }

  function save(state) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const temporary = `${file}.${process.pid}.tmp`
    fs.writeFileSync(temporary, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
    fs.renameSync(temporary, file)
    cache = state
    try {
      stamp = fs.statSync(file).mtimeMs
    } catch {
      stamp = -1
    }
  }

  return { file, load, save }
}

/** Compare paths as one canonical, separator-normalized spelling. */
function canonicalPath(value) {
  if (typeof value !== 'string' || value === '') return ''
  let resolved
  try {
    resolved = path.resolve(value)
  } catch {
    return ''
  }
  let out = resolved.replace(/\\/g, '/').replace(/\/+$/, '')
  if (out === '') out = '/'
  if (process.platform === 'win32') out = out.toLowerCase()
  return out
}

function findWorkspace(workspaces, state, cwd) {
  const target = canonicalPath(cwd)
  if (target === '') return null
  let best = null
  for (const workspace of workspaces) {
    if (state.workspaces[workspace.id] === undefined) continue
    const root = canonicalPath(workspace.path)
    if (root === '') continue
    if (target !== root && !target.startsWith(`${root}/`)) continue
    if (best === null || root.length > best.root.length) best = { workspace, root }
  }
  if (best === null) return null
  return { workspace: best.workspace, entry: state.workspaces[best.workspace.id] }
}

function renderPrompt(state, workspaces, cwd) {
  const hit = findWorkspace(workspaces, state, cwd)
  const globalText = state.global
  const workspaceText = hit === null ? '' : hit.entry.text
  if (globalText === '' && workspaceText === '') return ''
  const parts = [INTRO]
  if (globalText !== '') parts.push('', '## 全局提示词', '', globalText)
  if (workspaceText !== '') {
    const title = hit.workspace.title !== '' ? hit.workspace.title : hit.workspace.path
    parts.push('', `## 工作区提示词（${title}）`, '', workspaceText)
  }
  return parts.join('\n')
}

/** Read the live workspace rows; a registry failure propagates to the caller. */
function listWorkspaces(ctx) {
  const registry = ctx.get('workspaceRegistry')
  if (registry === undefined) return []
  return registry.list().map(workspace => ({
    id: String(workspace.id),
    title: String(workspace.title === undefined ? '' : workspace.title),
    path: String(workspace.path === undefined ? '' : workspace.path),
    sessionCount: Array.isArray(workspace.sessionIds) ? workspace.sessionIds.length : 0,
  }))
}

/** Prompt assembly must never fail because the workspace list is unavailable. */
function readWorkspaces(ctx) {
  try {
    return listWorkspaces(ctx)
  } catch {
    return []
  }
}

function serializeState(store, workspaces) {
  const state = store.load()
  return {
    global: state.global,
    workspaces: workspaces.map(workspace => {
      const entry = state.workspaces[workspace.id]
      return {
        ...workspace,
        text: entry === undefined ? '' : entry.text,
        updatedAt: entry === undefined ? '' : entry.updatedAt,
      }
    }),
    file: store.file,
    maxChars: MAX_TEXT_CHARS,
  }
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  response.end(body)
}

async function readJsonBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('request body is too large')
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text.trim() === '') return {}
  return JSON.parse(text)
}

const REWRITE_MAX_CHARS = 8 * 1024
const REWRITE_TIMEOUT_MS = 45_000
const REWRITE_SYSTEM = [
  'You rewrite a rough note into a clear, standard instruction prompt that an AI coding agent must always follow.',
  '',
  'Rules:',
  '- Keep every fact in the draft (names, paths, commands, versions, environment details). Never invent or change facts.',
  "- Preserve the draft's language; do not translate it.",
  '- Prefer short imperative bullets, one requirement per line, no filler or repetition.',
  '- Keep it concise; stay under 1500 characters unless the draft is longer.',
  '- Do not add a title, a scope line, or any meta commentary.',
  '- The configured scope is context for you only; never repeat it in the output.',
  '- Output only the rewritten prompt: no preamble, no explanation, no quotes, no code fences.',
].join('\n')

/** Pick the default model, falling back to the first model any provider advertises. */
async function pickRewriteModel(ctx) {
  const llm = ctx.get('llm')
  if (llm === undefined) throw new Error('模型服务不可用')
  const defaultModel = ctx.get('agentDefaultModel')
  if (defaultModel !== undefined) {
    try {
      const selection = defaultModel.currentSelection()
      if (selection !== undefined
        && typeof selection.provider === 'string' && selection.provider !== ''
        && typeof selection.model === 'string' && selection.model !== '') {
        return { provider: selection.provider, model: selection.model }
      }
    } catch {
      // Fall through to the first advertised model.
    }
  }
  for (const provider of llm.listProviders()) {
    try {
      const models = await llm.listModels(provider.id)
      if (models.length > 0) return { provider: provider.id, model: models[0].id }
    } catch {
      // Try the next provider.
    }
  }
  throw new Error('没有可用的模型')
}

async function rewriteWithModel(ctx, draft, scopeLabel, signal) {
  const llm = ctx.get('llm')
  if (llm === undefined) throw new Error('模型服务不可用')
  const { provider, model } = await pickRewriteModel(ctx)
  const stream = llm.stream({
    provider,
    model,
    system: `${REWRITE_SYSTEM}\n\nThis prompt configures: ${scopeLabel}.`,
    messages: [{
      role: 'user',
      content: [{ type: 'text', text: `<draft>\n${draft}\n</draft>` }],
    }],
    temperature: 0.2,
    maxTokens: 2048,
    signal,
  })
  let text = ''
  let failure
  for await (const chunk of stream) {
    if (chunk.type === 'text-delta') text += chunk.text
    else if (chunk.type === 'finish' && (chunk.reason.kind === 'error' || chunk.reason.kind === 'aborted')) {
      failure = chunk.reason.failure
    }
  }
  if (failure !== undefined) throw new Error(failure.message)
  let result = text.trim()
  const fenced = result.match(/^```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)\r?\n```$/)
  if (fenced !== null) result = fenced[1].trim()
  if (result === '') throw new Error('模型返回了空内容')
  return result
}

export function apply(ctx) {
  const file = storageFile()
  const store = createStore(file, ctx.logger)
  if (ctx.logger !== undefined) ctx.logger.info(`prompt-scope: prompts stored at ${file}`)

  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    // User text must reach the model literally: `{{...}}` is not a variable here.
    interpolate: false,
    text: (assembly) => {
      const agent = assembly === undefined ? undefined : assembly.agent
      if (agent === undefined) return ''
      let cwd
      try {
        const workingDirectory = ctx.get('workingDirectory')
        if (workingDirectory !== undefined) cwd = workingDirectory.get(agent.session)
      } catch {
        cwd = undefined
      }
      try {
        return renderPrompt(store.load(), readWorkspaces(ctx), cwd)
      } catch (error) {
        if (ctx.logger !== undefined) ctx.logger.warn(`prompt-scope: cannot render prompt: ${String(error)}`)
        return ''
      }
    },
  })

  ctx.inject(['webServer'], (host) => {
    host.effect(() => host.webServer.register({
      path: '/dsh-prompt-scope/state',
      handler: (request, response) => {
        if (request.method !== 'GET') {
          sendJson(response, 405, { error: 'method not allowed' })
          return
        }
        let workspaces
        try {
          workspaces = listWorkspaces(ctx)
        } catch {
          // An empty list would read as "no workspaces" and invite overwriting real prompts.
          sendJson(response, 500, { error: 'cannot read the workspace list' })
          return
        }
        sendJson(response, 200, serializeState(store, workspaces))
      },
    }), 'prompt-scope: state route')

    host.effect(() => host.webServer.register({
      path: '/dsh-prompt-scope/preview',
      handler: (request, response) => {
        if (request.method !== 'GET') {
          sendJson(response, 405, { error: 'method not allowed' })
          return
        }
        let url
        try {
          url = new URL(request.url === undefined ? '/' : request.url, 'http://localhost')
        } catch {
          sendJson(response, 400, { error: 'invalid request URL' })
          return
        }
        let workspaces
        try {
          workspaces = listWorkspaces(ctx)
        } catch {
          sendJson(response, 500, { error: 'cannot read the workspace list' })
          return
        }
        const workspaceId = url.searchParams.get('workspaceId')
        const workspace = workspaceId === null ? undefined : workspaces.find(item => item.id === workspaceId)
        const cwd = workspace === undefined ? (url.searchParams.get('path') ?? '') : workspace.path
        sendJson(response, 200, { text: renderPrompt(store.load(), workspaces, cwd) })
      },
    }), 'prompt-scope: preview route')

    host.effect(() => host.webServer.register({
      path: '/dsh-prompt-scope/save',
      handler: async (request, response) => {
        if (request.method !== 'POST') {
          sendJson(response, 405, { error: 'method not allowed' })
          return
        }
        let body
        try {
          body = await readJsonBody(request)
        } catch (error) {
          sendJson(response, 400, { error: error instanceof Error ? error.message : 'invalid body' })
          return
        }
        const current = store.load()
        const next = { version: 1, global: current.global, workspaces: { ...current.workspaces } }
        if (body.kind === 'global') {
          next.global = cleanText(body.text).trim()
        } else if (body.kind === 'workspace') {
          const id = typeof body.id === 'string' ? body.id.trim() : ''
          if (id === '' || id.length > 200) {
            sendJson(response, 400, { error: 'invalid workspace id' })
            return
          }
          const text = cleanText(body.text).trim()
          if (text === '') {
            delete next.workspaces[id]
          } else {
            let known
            try {
              known = listWorkspaces(ctx).find(workspace => workspace.id === id)
            } catch {
              sendJson(response, 500, { error: 'cannot read the workspace list' })
              return
            }
            next.workspaces[id] = {
              text,
              title: known === undefined ? cleanLabel(body.title, 200) : known.title,
              path: known === undefined ? cleanLabel(body.path, 1024) : known.path,
              updatedAt: new Date().toISOString(),
            }
          }
        } else {
          sendJson(response, 400, { error: 'unknown kind' })
          return
        }
        try {
          store.save(next)
        } catch (error) {
          if (ctx.logger !== undefined) ctx.logger.warn(`prompt-scope: cannot save prompts: ${String(error)}`)
          sendJson(response, 500, { error: 'cannot write the prompt file' })
          return
        }
        let workspaces
        try {
          workspaces = listWorkspaces(ctx)
        } catch {
          // The write succeeded; a workspace-list failure must not be reported as a save failure.
          sendJson(response, 200, { saved: true })
          return
        }
        sendJson(response, 200, serializeState(store, workspaces))
      },
    }), 'prompt-scope: save route')

    host.effect(() => host.webServer.register({
      path: '/dsh-prompt-scope/rewrite',
      handler: async (request, response) => {
        if (request.method !== 'POST') {
          sendJson(response, 405, { error: 'method not allowed' })
          return
        }
        let body
        try {
          body = await readJsonBody(request)
        } catch (error) {
          sendJson(response, 400, { error: error instanceof Error ? error.message : 'invalid body' })
          return
        }
        const draft = typeof body.text === 'string' ? body.text.trim() : ''
        if (draft === '') {
          sendJson(response, 400, { error: '没有可优化的内容' })
          return
        }
        if (draft.length > REWRITE_MAX_CHARS) {
          sendJson(response, 400, { error: '内容过长，无法优化' })
          return
        }
        const scopeLabel = body.scope === 'workspace'
          ? 'A single workspace'
          : 'All workspaces (global)'
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), REWRITE_TIMEOUT_MS)
        try {
          const text = await rewriteWithModel(ctx, draft, scopeLabel, controller.signal)
          sendJson(response, 200, { text })
        } catch (error) {
          if (ctx.logger !== undefined) ctx.logger.warn(`prompt-scope: rewrite failed: ${String(error)}`)
          const message = controller.signal.aborted ? '优化超时' : (error instanceof Error ? error.message : '无法优化')
          sendJson(response, 502, { error: message })
        } finally {
          clearTimeout(timer)
        }
      },
    }), 'prompt-scope: rewrite route')
  })
}
