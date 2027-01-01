import wdbBase from '../wdb-base.js'

async function query () {
  const WdbBase = await wdbBase.call(this)

  return class WdbQuery extends WdbBase {
    modal = ({ container, models, columns, fields, id }) => {
      const { jsonStringify } = this.app.waibuMpa
      const { upperFirst } = this.app.lib._
      const qsKey = this.app.waibu.config.qsKey
      const icon = this.params.attr.mini ? 'search' : (this.params.attr.icon ?? 'dotsThree')
      const applyBtn = !this.params.attr.mini ? '<c:btn color="primary" t:content="apply" margin="start-2" @click="submit()" />' : ''
      let parse = 'parse () {},'
      if (!this.params.attr.mini) {
        parse = `parse () {
            this.builder = document.getElementById('${id}').value
            if (!this.builder.includes(':')) this.builder = ''
            if (_.isEmpty(this.builder)) return
            const tokens = _.merge({}, this.ops, {
              in: ':[',
              between: ':{',
              contains: ':~',
              starts: ':~^',
              ends: ':~$$',
              '!in': ':-[',
              '!between': ':-{',
              '!contains': ':-~',
              '!starts': ':-~^',
              '!ends': ':-~$$'
            })
            for (const part of this.builder.split('+')) {
              let [f, ...opv] = part.split(':')
              opv = ':' + opv.join(':')
              this.selected.push(f)
              let op
              let val
              _.each(tokens, (v, k) => {
                if (opv.slice(0, v.length) === v) {
                  op = k
                  val = opv.slice(v.length).replaceAll('[', '').replaceAll('{', '').replaceAll(']', '').replaceAll('}', '').replaceAll('\\'', '')
                }
              })
              if (_.isEmpty(op)) continue
              this[f + 'Op'] = op
              if (op === 'between') {
                const vals = val.split(',')
                this[f + 'Val'] = vals[0]
                this[f + 'Val2'] = vals[1]
              } else {
                this[f + 'Val'] = val
              }
            }
          },
        `
      }
      return `
        <c:${container} ${container === 'drawer' ? 'divider' : ''} trigger-color="secondary" trigger-icon="${icon}" trigger-on-end t:title="queryBuilder" x-ref="query" x-data="{
          fields: ${jsonStringify(fields, true)},
          builder: '',
          selected: [],
          ${models.join(',\n')},
          ops: { eq: ':', neq: ':-', gt: ':>', gte: ':>=', lt: ':<', lte: ':<=' },
          opsIn (v, neg) { return ':' + (neg ? '-' : '') + '[' + this.expandArray(v) + ']' },
          opsBetween (v, v2, neg) { return ':' + (neg ? '-' : '') + '{' + this.expandArray(v) + ',' + this.expandArray(v2) + '}' },
          opsExt (v, neg, ext) {
            let prefix = (neg ? '-' : '') + '~'
            if (ext) prefix += ext
            return ':' + prefix + '\\'' + v + '\\''
          },
          ${parse}
          expandArray (val = '') {
            return _.map(val.split(','), item => {
              item = _.trim(item)
              if (Number(item)) return item
              return '\\'' + item + '\\''
            })
          },
          rebuild () {
            const items = []
            for (const sel of this.selected) {
              const key = this[sel + 'Op']
              let val = this[sel + 'Val']
              let val2 = this[sel + 'Val2']
              if (_.isEmpty(val)) continue
              if (key === 'between' && _.isEmpty(val2)) continue
              let item
              if (key === 'in') item = this.opsIn(val)
              else if (key === '!in') item = this.opsIn(val, true)
              else if (key === 'between') item = this.opsBetween(val, val2, false)
              else if (key === '!between') item = this.opsBetween(val, val2, true)
              else if (key === 'contains') item = this.opsExt(val)
              else if (key === '!contains') item = this.opsExt(val, true)
              else if (key === 'starts') item = this.opsExt(val, false, '^')
              else if (key === '!starts') item = this.opsExt(val, true, '^')
              else if (key === 'ends') item = this.opsExt(val, false, '$$')
              else if (key === '!ends') item = this.opsExt(val, true, '$$')
              else if (val.includes(' ')) item = this.ops[key] + '\\'' + val + '\\''
              else item = this.ops[key] + val
              items.push(sel + item)
            }
            this.builder = items.join('+')
          },
          submit (run) {
            if (run) {
              const url = new URL(window.location.href)
              const params = new URLSearchParams(url.search)
              params.set('${qsKey.page}', 1)
              params.set('${qsKey.query}', this.builder ?? '')
              window.location.href = '?' + params.toString()
            } else $dispatch('on-query', this.builder)
            const instance = wbs.getInstance('${upperFirst(container)}', $refs.query)
            instance.hide()
          }
        }" x-init="
          parse()
          const ops = _.map(fields, f => (f + 'Op'))
          const vals = _.map(fields, f => (f + 'Val'))
          const vals2 = _.map(fields, f => (f + 'Val2'))
          const watcher = ['selected', ...ops, ...vals, ...vals2].join(',')
          $watch(watcher, v => rebuild())
        " ${this.params.attr.modal ? '' : 'style="width:600px;"'}>
          <c:div>
            <c:grid-row gutter="all:2">
              <c:grid-col col="12">
                <c:form-textarea x-model="builder" readonly rows="4"/>
              </c:grid-col>
              ${columns.join('\n')}
            </c:grid-row>
          </c:div>
          <c:div padding="top:4" position="type:sticky-bottom" style="background-color:var(--bs-offcanvas-bg);">
            <c:div flex="justify-content:end">
              <c:btn color="secondary" t:content="close" dismiss="${container}" />
              ${applyBtn}
              <c:btn color="primary" t:content="submitQuery" margin="start-2" @click="submit(true)" />
            </c:div>
          </c:div>
        </c:${container}>
      `
    }

    build = async () => {
      const { req } = this.component
      const { generateId } = this.app.lib.aneka
      const { join } = this.app.bajo
      const { find, get, without, isEmpty, filter } = this.app.lib._
      const qsKey = this.app.waibu.config.qsKey
      const schema = get(this, 'component.locals.schema', {})
      if (schema.view.disabled.includes('find')) {
        this.params.html = ''
        return
      }
      let fields = without(get(this, `component.locals._meta.query.${qsKey.fields}`, '').split(','), '')
      if (isEmpty(fields)) fields = schema.view.fields
      fields = filter(fields, f => schema.sortables.includes(f))
      const id = generateId('alpha')
      const columns = []
      const models = []
      for (const f of schema.view.fields) {
        if (!fields.includes(f)) continue
        const prop = find(schema.properties, { name: f })
        const ops = []
        if (['float', 'double', 'integer', 'smallint'].includes(prop.type)) ops.push('eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between')
        else if (['datetime', 'date', 'time'].includes(prop.type)) ops.push('eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'in')
        else if (['boolean'].includes(prop.type)) ops.push('eq', 'neq')
        else ops.push('eq', 'neq', 'in', 'contains', 'starts', 'ends', '!in', '!contains', '!starts', '!ends')
        if (ops.length === 0) continue
        const sels = ops.map(o => `<c:option value="${o}">${req.t('op.' + o)}</c:option>`)
        models.push(`${f}Op: 'eq'`, `${f}Val: ''`, `${f}Val2: ''`)
        const label = this.component.req.t(get(schema, `view.label.${f}`, `field.${f}`))
        const items = [`
          <c:grid-col col="4-md 6-sm" flex="align-items:center">
            <c:form-check x-model="selected" t:label="${label}" value="${f}" />
          </c:grid-col>
          <c:grid-col col="2-md 6-sm">
            <c:form-select x-model="${f}Op">
              ${sels.join('\n')}
            </c:form-select>
          </c:grid-col>
          <c:grid-col col="6-md 12-sm">
            <c:grid-row gutter="1"><c:grid-col>`]
        if (prop.type === 'datetime') {
          items.push(`<c:form-datetime x-model="${f}Val" />`)
        } else {
          items.push(`<c:form-input x-model="${f}Val" />`)
        }
        items.push(`</c:grid-col><c:grid-col x-show="${f}Op === 'between'">`)
        if (prop.type === 'datetime') {
          items.push(`<c:form-datetime x-model="${f}Val2" wrapper-margin="start-2"/>`)
        } else {
          items.push(`<c:form-input x-model="${f}Val2" wrapper-margin="start-2" />`)
        }
        items.push('</c:grid-col></c:grid-row></c:grid-col>')
        columns.push(items.join('\n'))
      }
      this.params.noTag = true
      const container = this.params.attr.modal ? 'modal' : 'drawer'
      const scanables = (this.schema.scanables ?? []).map(item => req.t(`field.${item}`))
      if (this.params.attr.mini) {
        this.params.html = await this.component.buildSentence(`
          ${this.modal({ container, models, columns, fields, id })}
        `)
      } else {
        let placeholder = this.params.attr.placeholder
        if (!placeholder) placeholder = scanables.length > 0 ? req.t('queryHint%s', join(scanables, { separator: ', ', lastSeparator: 'or' })) : req.t('query')
        const submitBtn = `
          <c:form-input-addon>
            <c:btn t:content="submit" @click="submit" @on-submit.window="submit()" color="secondary" />
          </c:form-input-addon>`
        this.params.html = await this.component.buildSentence(`
          <c:div x-data="{
            query: '',
            submit () {
              const val = document.getElementById('${id}').value ?? ''
              const url = new URL(window.location.href)
              const params = new URLSearchParams(url.search)
              params.set('${qsKey.page}', 1)
              params.set('${qsKey.query}', val)
              window.location.href = '${this.params.attr.href ?? ''}?' + params.toString()
            }
          }" x-init="
            const url = new URL(window.location.href)
            query = url.searchParams.get('${qsKey.query}') ?? ''
          ">
            <c:form-input type="search" placeholder="${placeholder}" id="${id}" x-model="query" @on-query.window="query = $event.detail ?? ''" @keyup.enter="submit()">
              <c:form-input-addon>
                ${this.modal({ container, models, columns, fields, id })}
              </c:form-input-addon>
              ${this.params.attr.noSubmitButton ? '' : submitBtn}
            </c:form-input>
          </c:div>
        `)
      }
    }
  }
}

export default query
