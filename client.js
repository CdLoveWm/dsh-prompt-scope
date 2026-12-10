/**
 * Client half of the prompt-scope bundle: one Settings page that edits the
 * global prompt and each workspace's prompt. Data lives in the Host half; this
 * page only reads and writes it over the plugin's own same-origin routes.
 */
window.__ModuleLoader__.load({
  id: 'dsh-prompt-scope',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-prompt-scope'

    const zh = {
      nav: '提示词',
      title: '提示词',
      desc: '把固定提示词注入每次模型请求的系统提示词。全局提示词对所有工作区生效；工作区提示词只对该工作区目录（含子目录）下的会话生效。',
      autosave: '编辑会自动保存，并在下一次模型请求时生效。',
      global: '全局提示词',
      globalHint: '对所有工作区生效，例如「所有回答使用中文」。',
      globalPlaceholder: '例如：所有回答使用中文；先给结论再给理由；不确定时明确说明。',
      workspace: '工作区提示词',
      workspaceHint: '只对工作区目录（含子目录）下的会话生效，例如技术栈、分支策略、构建和测试约定。',
      workspacePlaceholder: '例如：本项目使用 pnpm；改动前先跑测试；提交信息使用中文。',
      sessions: '个会话',
      empty: '还没有工作区。创建一个工作区后，就可以为它设置专属提示词。',
      loading: '正在加载…',
      retry: '重试',
      edit: '编辑',
      collapse: '收起',
      clear: '清空',
      confirmClear: '确认清空',
      preview: '预览',
      hidePreview: '收起预览',
      saved: '已保存',
      saving: '保存中…',
      saveFailed: '保存失败',
      loadFailed: '加载失败',
      reload: '重新加载',
      reloadHint: '重新读取工作区列表和已保存的提示词',
      storage: '存储位置',
      privacy: '提示词会随每次请求发送给模型，并以明文保存在上面的文件中；请不要填写无需让模型知道的机密。',
      previewEmpty: '当前没有可用的提示词内容。',
      polish: 'AI 优化',
      polishing: '优化中…',
      polishHint: '把当前文本整理成更规范的提示词',
      undo: '撤销',
      rewriteFailed: '优化失败',
    }
    const en = {
      nav: 'Prompts',
      title: 'Prompts',
      desc: 'Fixed instructions injected into the system prompt of every model request. The global prompt applies everywhere; a workspace prompt applies only to sessions in that workspace directory (subdirectories included).',
      autosave: 'Edits save automatically and apply to the next model request.',
      global: 'Global prompt',
      globalHint: 'Applies to every workspace, for example “Answer in Chinese only”.',
      globalPlaceholder: 'For example: answer in Chinese; lead with the conclusion; say so when unsure.',
      workspace: 'Workspace prompts',
      workspaceHint: 'Applies only to sessions in that workspace directory (subdirectories included), for example tech stack, branch policy, build and test conventions.',
      workspacePlaceholder: 'For example: this project uses pnpm; run tests before committing; write commit messages in English.',
      sessions: 'sessions',
      empty: 'No workspaces yet. Create a workspace to give it its own prompt.',
      loading: 'Loading…',
      retry: 'Retry',
      edit: 'Edit',
      collapse: 'Collapse',
      clear: 'Clear',
      confirmClear: 'Confirm clear',
      preview: 'Preview',
      hidePreview: 'Hide preview',
      saved: 'Saved',
      saving: 'Saving…',
      saveFailed: 'Save failed',
      loadFailed: 'load failed',
      reload: 'Reload',
      reloadHint: 'Read the workspace list and saved prompts again',
      storage: 'Stored at',
      privacy: 'Prompts are sent to the model with every request and stored in plain text in the file above. Do not put secrets there that the model should not see.',
      previewEmpty: 'Nothing to inject right now.',
      polish: 'Polish',
      polishing: 'Polishing…',
      polishHint: 'Rewrite the current text as a clearer, standard prompt',
      undo: 'Undo',
      rewriteFailed: 'Polish failed',
    }

    const CSS = `
.ps-page { display:flex; flex-direction:column; gap:22px; padding:24px clamp(16px, 4vw, 24px) 48px; max-width:760px; color:var(--dsw-alias-label-primary); font:inherit; }
.ps-head h2 { margin:0 0 6px; font-size:15px; font-weight:600; }
.ps-head p { margin:0; color:var(--dsw-alias-label-secondary); font-size:12.5px; line-height:1.6; }
.ps-error { margin:0; padding:10px 12px; border:1px solid var(--dsw-alias-state-error-primary); border-radius:8px; color:var(--dsw-alias-state-error-primary); font-size:12.5px; line-height:1.5; }
.ps-error-card { display:flex; flex-direction:column; gap:10px; padding:16px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); }
.ps-block { display:flex; flex-direction:column; gap:8px; }
.ps-label-row { display:flex; align-items:center; gap:8px; min-height:22px; }
.ps-label { font-size:13px; font-weight:600; }
.ps-hint { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.55; }
.ps-status { margin-left:auto; font-size:12px; color:var(--dsw-alias-label-secondary); white-space:nowrap; }
.ps-status[data-tone="ok"] { color:var(--dsw-alias-state-success-primary); }
.ps-status[data-tone="error"] { color:var(--dsw-alias-state-error-primary); }
.ps-counter { margin-left:auto; color:var(--dsw-alias-label-secondary); font-size:11.5px; font-variant-numeric:tabular-nums; }
.ps-counter[data-tone="warn"] { color:var(--dsw-alias-state-warn-primary); }
.ps-textarea { width:100%; box-sizing:border-box; min-height:118px; resize:vertical; padding:10px 12px; border-radius:8px; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); color:inherit; font:inherit; font-size:13px; line-height:1.55; }
.ps-textarea::placeholder { color:var(--dsw-alias-label-secondary); opacity:.75; }
.ps-textarea:focus { border-color:var(--dsw-alias-brand-primary); }
.ps-textarea:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.ps-list { display:flex; flex-direction:column; gap:10px; }
.ps-card { display:flex; flex-direction:column; gap:9px; padding:12px 14px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); }
.ps-card-head { display:flex; flex-wrap:wrap; align-items:center; gap:8px; row-gap:6px; min-width:0; }
.ps-title { min-width:0; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:13px; font-weight:600; }
.ps-path { flex:1 1 140px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--dsw-alias-label-secondary); font-size:11.5px; font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.ps-count { color:var(--dsw-alias-label-secondary); font-size:11.5px; white-space:nowrap; }
.ps-actions { display:flex; align-items:center; gap:6px; margin-left:auto; }
.ps-row-actions { display:flex; align-items:center; gap:6px; }
.ps-btn { display:inline-flex; align-items:center; gap:4px; font:inherit; font-size:12px; line-height:1.4; color:var(--dsw-alias-label-secondary); background:transparent; border:1px solid var(--dsw-alias-border-l1); border-radius:6px; padding:3px 9px; cursor:pointer; }
.ps-btn:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.ps-btn:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; border-color:var(--dsw-alias-brand-primary); }
.ps-btn:disabled { opacity:.5; cursor:default; }
.ps-sparkle { flex:none; }
.ps-preview { margin:0; padding:10px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.55; white-space:pre-wrap; word-break:break-word; }
.ps-empty { padding:18px; border:1px dashed var(--dsw-alias-border-l2); border-radius:10px; color:var(--dsw-alias-label-secondary); font-size:12.5px; text-align:center; line-height:1.6; }
.ps-footer { margin:0; color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.6; }
.ps-footer code { font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size:11px; word-break:break-all; }
`

    async function requestJson(url, body) {
      const response = await fetch(url, body === undefined
        ? { cache: 'no-store' }
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
            cache: 'no-store',
          })
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        const message = payload !== null && typeof payload.error === 'string' ? payload.error : `HTTP ${response.status}`
        throw new Error(message)
      }
      return payload === null ? {} : payload
    }

    function errorText(error) {
      return String(error !== null && error !== undefined && error.message !== undefined ? error.message : error)
    }

    function SparkleIcon() {
      return h('svg', {
        className: 'ps-sparkle',
        width: 12,
        height: 12,
        viewBox: '0 0 16 16',
        'aria-hidden': 'true',
        focusable: 'false',
      }, h('path', {
        d: 'M8 1.4l1.5 4.1 4.1 1.5-4.1 1.5L8 12.6 6.5 8.5 2.4 7l4.1-1.5z',
        fill: 'currentColor',
      }))
    }

    function Page(props) {
      const t = props.t
      const [loaded, setLoaded] = React.useState(false)
      const [rows, setRows] = React.useState([])
      const [file, setFile] = React.useState('')
      const [maxChars, setMaxChars] = React.useState(32768)
      const [globalText, setGlobalText] = React.useState('')
      const [drafts, setDrafts] = React.useState({})
      const [status, setStatus] = React.useState({})
      const [loadError, setLoadError] = React.useState('')
      const [expanded, setExpanded] = React.useState({})
      const [previews, setPreviews] = React.useState({})
      const [clearArmed, setClearArmed] = React.useState('')
      const [rewriting, setRewriting] = React.useState({})
      const [undoText, setUndoText] = React.useState({})
      const timers = React.useRef(new Map())
      const pendingBodies = React.useRef(new Map())
      const versions = React.useRef(new Map())
      const clearTimer = React.useRef(undefined)

      const applyPayload = React.useCallback((payload) => {
        const workspaces = Array.isArray(payload.workspaces) ? payload.workspaces : []
        setRows(workspaces)
        setFile(typeof payload.file === 'string' ? payload.file : '')
        setMaxChars(typeof payload.maxChars === 'number' && payload.maxChars > 0 ? payload.maxChars : 32768)
        setGlobalText(typeof payload.global === 'string' ? payload.global : '')
        const nextDrafts = {}
        for (const workspace of workspaces) {
          nextDrafts[workspace.id] = typeof workspace.text === 'string' ? workspace.text : ''
        }
        setDrafts(nextDrafts)
        setPreviews({})
        setUndoText({})
        setClearArmed('')
      }, [])

      React.useEffect(() => {
        let alive = true
        requestJson('/dsh-prompt-scope/state').then((payload) => {
          if (!alive) return
          applyPayload(payload)
          setLoaded(true)
          setLoadError('')
        }).catch((error) => {
          if (alive) setLoadError(errorText(error))
        })
        const pending = timers.current
        const bodies = pendingBodies.current
        const armed = clearTimer
        return () => {
          alive = false
          for (const timer of pending.values()) clearTimeout(timer)
          pending.clear()
          if (armed.current !== undefined) clearTimeout(armed.current)
          // Closing Settings must not drop an edit that is still in its debounce window.
          for (const body of bodies.values()) requestJson('/dsh-prompt-scope/save', body).catch(() => {})
          bodies.clear()
        }
      }, [applyPayload])

      const bump = (key) => {
        const next = (versions.current.get(key) || 0) + 1
        versions.current.set(key, next)
        return next
      }
      const isCurrent = (key, version) => (versions.current.get(key) || 0) === version

      const setFieldStatus = (key, tone, text) => {
        setStatus((current) => ({ ...current, [key]: { tone, text } }))
      }

      const saveNow = (key, body, version) => {
        pendingBodies.current.delete(key)
        return requestJson('/dsh-prompt-scope/save', body).then((payload) => {
          if (Array.isArray(payload.workspaces)) setRows(payload.workspaces)
          if (isCurrent(key, version)) setFieldStatus(key, 'ok', t('saved'))
        }).catch(() => {
          if (isCurrent(key, version)) {
            // Keep the body queued so unmount or a later flush can retry it.
            if (!pendingBodies.current.has(key)) pendingBodies.current.set(key, body)
            setFieldStatus(key, 'error', t('saveFailed'))
          }
        })
      }

      const schedule = (key, body) => {
        const pending = timers.current
        const previous = pending.get(key)
        if (previous !== undefined) clearTimeout(previous)
        setFieldStatus(key, 'pending', t('saving'))
        const version = bump(key)
        pendingBodies.current.set(key, body)
        const timer = setTimeout(() => {
          pending.delete(key)
          saveNow(key, body, version)
        }, 650)
        pending.set(key, timer)
      }

      const flush = (key) => {
        const body = pendingBodies.current.get(key)
        if (body === undefined) return Promise.resolve()
        const timer = timers.current.get(key)
        if (timer !== undefined) {
          clearTimeout(timer)
          timers.current.delete(key)
        }
        return saveNow(key, body, bump(key))
      }

      const reload = () => {
        const keys = [...pendingBodies.current.keys()]
        Promise.all(keys.map((key) => flush(key))).catch(() => {}).then(() => {
          requestJson('/dsh-prompt-scope/state').then((payload) => {
            applyPayload(payload)
            setLoaded(true)
            setLoadError('')
          }).catch((error) => {
            setLoadError(errorText(error))
          })
        })
      }

      const clearUndo = (key) => {
        setUndoText((current) => {
          if (current[key] === undefined) return current
          const next = { ...current }
          delete next[key]
          return next
        })
      }

      const writeGlobal = (value, fromRewrite = false) => {
        setGlobalText(value)
        if (!fromRewrite) clearUndo('global')
        schedule('global', { kind: 'global', text: value })
      }

      const writeWorkspace = (id, value, fromRewrite = false) => {
        const key = `ws:${id}`
        setDrafts((current) => ({ ...current, [id]: value }))
        setPreviews((current) => {
          if (current[id] === undefined) return current
          const next = { ...current }
          delete next[id]
          return next
        })
        if (!fromRewrite) clearUndo(key)
        schedule(key, { kind: 'workspace', id, text: value })
      }

      const rewrite = (key, text, scope, meta) => {
        if (text.trim() === '' || rewriting[key] === true) return
        setRewriting((current) => ({ ...current, [key]: true }))
        requestJson('/dsh-prompt-scope/rewrite', { text, scope, ...meta }).then((payload) => {
          const next = typeof payload.text === 'string' ? payload.text.trim() : ''
          if (next === '') throw new Error('empty rewrite')
          setUndoText((current) => ({ ...current, [key]: text }))
          if (key === 'global') writeGlobal(next, true)
          else writeWorkspace(key.slice(3), next, true)
        }).catch(() => {
          setFieldStatus(key, 'error', t('rewriteFailed'))
        }).finally(() => {
          setRewriting((current) => {
            if (current[key] !== true) return current
            const next = { ...current }
            delete next[key]
            return next
          })
        })
      }

      const undo = (key) => {
        const previous = undoText[key]
        if (previous === undefined) return
        if (key === 'global') writeGlobal(previous, true)
        else writeWorkspace(key.slice(3), previous, true)
        clearUndo(key)
      }

      const toggleExpanded = (id) => {
        setExpanded((current) => ({ ...current, [id]: current[id] !== true }))
      }

      const clearWorkspace = (workspace) => {
        const value = drafts[workspace.id] === undefined ? '' : drafts[workspace.id]
        if (value.trim() === '') return
        if (clearArmed !== workspace.id) {
          setClearArmed(workspace.id)
          if (clearTimer.current !== undefined) clearTimeout(clearTimer.current)
          clearTimer.current = setTimeout(() => setClearArmed(''), 3000)
          return
        }
        setClearArmed('')
        if (clearTimer.current !== undefined) {
          clearTimeout(clearTimer.current)
          clearTimer.current = undefined
        }
        writeWorkspace(workspace.id, '')
      }
      const togglePreview = (workspace) => {
        const id = workspace.id
        if (previews[id] !== undefined) {
          setPreviews((current) => {
            const next = { ...current }
            delete next[id]
            return next
          })
          return
        }
        flush(`ws:${id}`).then(() => requestJson(`/dsh-prompt-scope/preview?workspaceId=${encodeURIComponent(id)}`)).then((payload) => {
          setPreviews((current) => ({ ...current, [id]: typeof payload.text === 'string' ? payload.text : '' }))
        }).catch(() => {
          setPreviews((current) => ({ ...current, [id]: t('loadFailed') }))
        })
      }

      if (!loaded) {
        return h('div', { className: 'ps-page' },
          h('div', { className: 'ps-head' },
            h('h2', null, t('title')),
            h('p', null, t('desc'))),
          loadError === ''
            ? h('div', { className: 'ps-empty' }, t('loading'))
            : h('div', { className: 'ps-error-card' },
                h('p', { className: 'ps-error', role: 'alert' }, loadError),
                h('div', null, h('button', { className: 'ps-btn', type: 'button', onClick: reload }, t('retry')))))
      }

      const globalStatus = status.global
      const globalLength = globalText.length
      const globalWarn = globalLength > maxChars * 0.8

      return h('div', { className: 'ps-page' },
        h('div', { className: 'ps-head' },
          h('h2', null, t('title')),
          h('p', null, t('desc')),
          h('p', { className: 'ps-hint' }, t('autosave'))),
        loadError !== '' ? h('p', { className: 'ps-error', role: 'alert' }, loadError) : null,
        h('section', { className: 'ps-block' },
          h('div', { className: 'ps-label-row' },
            h('label', { className: 'ps-label', htmlFor: 'ps-global' }, t('global')),
            globalStatus === undefined
              ? null
              : h('span', { className: 'ps-status', role: 'status', 'data-tone': globalStatus.tone }, globalStatus.text)),
          h('p', { className: 'ps-hint' }, t('globalHint')),
          h('textarea', {
            id: 'ps-global',
            className: 'ps-textarea',
            rows: 5,
            spellCheck: false,
            maxLength: maxChars,
            readOnly: rewriting.global === true,
            placeholder: t('globalPlaceholder'),
            value: globalText,
            onChange: (event) => writeGlobal(event.target.value),
            onBlur: () => flush('global'),
          }),
          h('div', { className: 'ps-row-actions' },
            h('button', {
              className: 'ps-btn',
              type: 'button',
              disabled: globalText.trim() === '' || rewriting.global === true,
              title: t('polishHint'),
              onClick: () => rewrite('global', globalText, 'global'),
            }, h(SparkleIcon), rewriting.global === true ? t('polishing') : t('polish')),
            undoText.global === undefined
              ? null
              : h('button', { className: 'ps-btn', type: 'button', onClick: () => undo('global') }, t('undo')),
            globalWarn
              ? h('span', { className: 'ps-counter', 'data-tone': 'warn' }, `${globalLength} / ${maxChars}`)
              : null)),
        h('section', { className: 'ps-block' },
          h('div', { className: 'ps-label-row' },
            h('span', { className: 'ps-label' }, t('workspace')),
            h('button', { className: 'ps-btn', type: 'button', title: t('reloadHint'), onClick: reload }, t('reload'))),
          h('p', { className: 'ps-hint' }, t('workspaceHint')),
          rows.length === 0
            ? h('div', { className: 'ps-empty' }, t('empty'))
            : h('div', { className: 'ps-list' }, rows.map((workspace) => {
                const open = expanded[workspace.id] === true
                const key = `ws:${workspace.id}`
                const fieldStatus = status[key]
                const value = drafts[workspace.id] === undefined ? '' : drafts[workspace.id]
                const preview = previews[workspace.id]
                const title = workspace.title !== '' ? workspace.title : workspace.id
                const armed = clearArmed === workspace.id
                return h('div', { className: 'ps-card', key: workspace.id },
                  h('div', { className: 'ps-card-head' },
                    h('span', { className: 'ps-title', title }, title),
                    h('span', { className: 'ps-path', title: workspace.path }, workspace.path),
                    h('span', { className: 'ps-count' }, `${workspace.sessionCount} ${t('sessions')}`),
                    h('div', { className: 'ps-actions' },
                      fieldStatus === undefined
                        ? null
                        : h('span', { className: 'ps-status', role: 'status', 'data-tone': fieldStatus.tone }, fieldStatus.text),
                      h('button', {
                        className: 'ps-btn',
                        type: 'button',
                        'aria-expanded': open,
                        'aria-label': `${open ? t('collapse') : t('edit')}: ${title}`,
                        onClick: () => toggleExpanded(workspace.id),
                      }, open ? t('collapse') : t('edit')))),
                  open
                    ? h('div', { className: 'ps-block' },
                        h('textarea', {
                          className: 'ps-textarea',
                          rows: 5,
                          spellCheck: false,
                          maxLength: maxChars,
                          readOnly: rewriting[key] === true,
                          'aria-label': `${t('workspace')}: ${title}`,
                          placeholder: t('workspacePlaceholder'),
                          value,
                          onChange: (event) => writeWorkspace(workspace.id, event.target.value),
                          onBlur: () => flush(key),
                        }),
                        h('div', { className: 'ps-row-actions' },
                          h('button', {
                            className: 'ps-btn',
                            type: 'button',
                            disabled: value.trim() === '' || rewriting[key] === true,
                            title: t('polishHint'),
                            'aria-label': `${t('polish')}: ${title}`,
                            onClick: () => rewrite(key, value, 'workspace', { title, path: workspace.path }),
                          }, h(SparkleIcon), rewriting[key] === true ? t('polishing') : t('polish')),
                          h('button', {
                            className: 'ps-btn',
                            type: 'button',
                            disabled: value.trim() === '',
                            'aria-label': `${armed ? t('confirmClear') : t('clear')}: ${title}`,
                            onClick: () => clearWorkspace(workspace),
                          }, armed ? t('confirmClear') : t('clear')),
                          h('button', {
                            className: 'ps-btn',
                            type: 'button',
                            'aria-label': `${preview === undefined ? t('preview') : t('hidePreview')}: ${title}`,
                            onClick: () => togglePreview(workspace),
                          }, preview === undefined ? t('preview') : t('hidePreview')),
                          undoText[key] === undefined
                            ? null
                            : h('button', { className: 'ps-btn', type: 'button', onClick: () => undo(key) }, t('undo')),
                          value.length > maxChars * 0.8
                            ? h('span', { className: 'ps-counter', 'data-tone': 'warn' }, `${value.length} / ${maxChars}`)
                            : null))
                    : null,
                  preview === undefined
                    ? null
                    : h('pre', { className: 'ps-preview' }, preview === '' ? t('previewEmpty') : preview))
              }))),
        file === ''
          ? null
          : h('p', { className: 'ps-footer' },
              t('storage') + ': ',
              h('code', null, file),
              h('br'),
              t('privacy')))
    }

    return {
      name: NS,
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), `${NS}: dictionaries`)
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.promptScope = '1'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, `${NS}: styles`)
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 25,
          label: () => t('nav'),
          locale: NS,
        }, () => h(Page, { t })))
      },
    }
  },
})
