// Catalog for the read-only report used in the prototype.
export const queryName = 'Carteira de Pedidos (Empresa/Hist/Data Entrega)'
export const tableLinks = [
  { alias: 'Empresa', table: 'Entidade', parent: 'Pedidos', on: 'Empresa.Id_Ent = Pedidos.id_Empresa' },
  { alias: 'Cliente', table: 'Entidade', parent: 'Pedidos', on: 'Cliente.Id_Ent = Pedidos.id_Cliente' },
  { alias: 'Item', table: 'It_Pedido', parent: 'Pedidos', on: 'Item.id_Ped = Pedidos.id_Ped' },
  {
    alias: 'HistFinanceiro',
    table: 'HistFinanceiro',
    parent: 'Pedidos',
    on: 'HistFinanceiro.IdHist = Pedidos.IdHist',
  },
  {
    alias: 'UnidMedidaVenda',
    table: 'Unid_Medidas',
    parent: 'Item',
    on: 'UnidMedidaVenda.id_uniMed = Item.id_uniMed',
  },
  {
    alias: 'Materiais',
    table: 'Materiais',
    parent: 'Item',
    on: 'Materiais.id_Produto = Item.id_Produto',
  },
  { alias: 'Natop', table: 'Naturezas_Operacao', parent: 'Item', on: 'Natop.id_Natop = Item.id_Natop' },
]
export const queryFields = [
  ['Empresa', 'cdEnt'],
  ['Empresa', 'Nome'],
  ['HistFinanceiro', 'cd_HistFin'],
  ['HistFinanceiro', 'dsHistFin'],
  ['Cliente', 'cdEnt'],
  ['Cliente', 'Nome'],
  ['Pedidos', 'dt_Pedido'],
  ['Pedidos', 'cdPedido'],
  ['Pedidos', 'cdPedido2'],
  ['Pedidos', 'PedidoCliente'],
  ['Materiais', 'cd_Referencia'],
  ['Materiais', 'ds_Prod'],
  ['Item', 'dt_LimiteEntrega'],
  ['Item', 'QtdSaldo'],
]
export const baseConditions = [
  "Pedidos.PierSitReg = 'ATV'",
  'Empresa.cdEnt BETWEEN :CodEmpIni AND :CodEmpFim',
  'Cliente.cdEnt BETWEEN :CodCliIni AND :CodCliFim',
  "Item.PierSitReg = 'ATV'",
  'Item.dt_LimiteEntrega BETWEEN :DataEntregaIni AND :DataEntregaFim',
  'HistFinanceiro.cd_HistFin BETWEEN :CodHistIni AND :CodHistFim',
  'Pedidos.dt_Pedido BETWEEN :dataPedIni AND :dataPedFim',
  'Pedidos.StatusPedido IN (:listaStaPed)',
]
export const sortFields = [
  'Empresa.cdEnt',
  'HistFinanceiro.cd_HistFin',
  'Item.dt_LimiteEntrega',
  'Pedidos.cdPedido',
]
