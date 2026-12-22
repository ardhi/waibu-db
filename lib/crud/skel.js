import allHandler from './all-handler.js'

async function skel (model, req, reply, { params = {}, tpl, layoutTpl, title, options = {} } = {}) {
  const { action } = req.params
  const { merge } = this.app.lib._
  const template = tpl ?? `waibuDb.template:/crud/${action}.html`
  const layout = layoutTpl ?? `waibuDb.layout:/crud/${action === 'list' ? 'default' : 'narrow'}.html`
  merge(params, { page: { layout, title } })
  return allHandler.call(this.app.waibuDb, { model, req, reply, action, params, template, options })
}

export default skel
