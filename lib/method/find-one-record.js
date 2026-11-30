import { prepCrud, processHandler } from '../util.js'

async function findOneRecord ({ model, req, reply, options = {}, noAutoFilter, transaction } = {}) {
  const { model: mdl, opts, filter, attachment } = await prepCrud.call(this, { model, req, reply, options, args: ['model'], noAutoFilter, transaction })

  async function handler (trx) {
    if (opts.trx === true) opts.trx = trx
    const ret = await mdl.findOneRecord(filter, { ...opts, dataOnly: false })
    if (attachment && ret.data) {
      const { params, options: attachOpts } = attachment ?? {}
      ret.data._attachments = await mdl.findAttachment(ret.data.id, params, attachOpts)
    }
    return ret
  }

  return await processHandler.call(this, { action: 'findOneRecord', model: mdl, handler, options: opts })
}

export default findOneRecord
