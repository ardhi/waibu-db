import echartsBase from './echarts.js'

async function echartsBar () {
  const WdbEcharts = await echartsBase.call(this)

  return class WdbEchartsBar extends WdbEcharts {
    build = async () => {
      const { jsonStringify } = this.app.waibuMpa
      const { merge } = this.app.lib._
      const style = this.params.attr.type ?? 'bar'
      merge(this.setting, {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          }
        },
        grid: {
          containLabel: true,
          top: 8,
          bottom: 0,
          left: 0,
          right: 0
        },
        xAxis: {
          type: 'category',
          data: [],
          axisTick: {
            alignWithLabel: true
          }
        },
        yAxis: {
          type: 'value'
        },
        series: [{
          data: [],
          type: style
        }]
      })
      const onLoad = []
      const remote = this.params.attr.remote ? this._parseBase64Attr(this.params.attr.remote) : {}
      const data = [
        `async load (params = {}) {
          const textColor = getComputedStyle(document.body).color
          this.chart.showLoading('default', { text: '' })
          const remote = params.remote ?? ${jsonStringify(remote, true)}
          const agg = remote.filter.aggregate ?? 'count'
          const keyName = remote.key.name ?? remote.filter.group
          const keyValue = remote.key.value ?? keyName + _.upperFirst(agg)
          const recs = await wmpa.fetchApi(remote.url, { fetching: false, headers: { 'X-Fmt': 'true' } }, remote.filter)
          const data = recs.map(r => ({ name: _.get(r, '_fmt.' + keyName) ?? r[keyName], value: r[keyValue], fvalue: _.get(r, '_fmt.' + keyValue) }))
          this.chart.hideLoading()
          let smooth = false
          let style = params.style ?? '${style}'
          if (style === 'lineSmooth') {
            smooth = true
            style = 'line'
          }
          this.option = params.option ?? {
            xAxis: { data: _.map(data, 'name') },
            series: [{ type: style, smooth, data: _.map(data, 'value') }]
          }
          _.set(this.option, 'xAxis.axisLabel.color', textColor, _.get(this.option, 'xAxis.axisLabel.color'))
          _.set(this.option, 'yAxis.axisLabel.color', textColor, _.get(this.option, 'yAxis.axisLabel.color'))
        }`,
        `async loadStatic (input, params = {}) {
          const { keyName, keyValue } = params
          const textColor = getComputedStyle(document.body).color
          const data = input.map(r => ({ name: _.get(r, '_fmt.' + keyName) ?? r[keyName], value: r[keyValue], fvalue: _.get(r, '_fmt.' + keyValue) }))
          let smooth = false
          let style = params.style ?? '${style}'
          if (style === 'lineSmooth') {
            smooth = true
            style = 'line'
          }
          this.option = params.option ?? {
            xAxis: { data: _.map(data, 'name') },
            series: [{ type: style, smooth, data: _.map(data, 'value') }]
          }
          _.set(this.option, 'xAxis.axisLabel.color', textColor, _.get(this.option, 'xAxis.axisLabel.color'))
          _.set(this.option, 'yAxis.axisLabel.color', textColor, _.get(this.option, 'yAxis.axisLabel.color'))
        }`
      ]
      if (!this.params.attr.noAutoLoad) {
        onLoad.push(`
          this.load()
        `)
      }
      this._build({ onLoad, data })
    }
  }
}

export default echartsBar
