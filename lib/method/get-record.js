import { prepCrud, getOneRecord, processHandler } from '../util.js'

async function getRecord ({ model, req, reply, id, options = {}, transaction, noAutoFilter } = {}) {
  const { model: mdl, recId, filter, attachment, opts } = await prepCrud.call(this, { model, req, reply, id, options, args: ['model', 'id'], transaction, noAutoFilter })
  const me = this

  async function handler (trx) {
    if (opts.trx === true) opts.trx = trx
    const ret = await getOneRecord.call(me, mdl, recId, filter, { ...opts, dataOnly: false })
    if (attachment && ret?.data) {
      const { params, options: attachOpts } = attachment ?? {}
      ret.data._attachments = await mdl.findAttachment(ret.data.id, params, attachOpts)
    }
    return ret
  }

  return await processHandler.call(this, { action: 'getRecord', model: mdl, handler, options: opts })
}

export default getRecord
