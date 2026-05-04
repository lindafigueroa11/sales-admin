import { customersService } from '@/domains/customers/services/customersService'
import { inventoryService } from '@/domains/inventory/services/inventoryService'
import { ordersService } from '@/domains/orders/services/ordersService'
import { posService } from '@/domains/pos/services/posService'
import { salesService as salesDomainService } from '@/domains/sales/services/salesService'
import { settingsService } from '@/domains/settings/services/settingsService'

export const salesService = {
  listSales: salesDomainService.listSales,
  createSale: salesDomainService.createSale,
  listOrders: ordersService.list,
  createOrder: ordersService.create,
  updateOrder: ordersService.update,
  updateOrderStatus: ordersService.updateStatus,
  listInventory: inventoryService.list,
  updateInventory: inventoryService.update,
  listPosPoints: posService.list,
  updatePosPoint: posService.update,
  listCustomers: customersService.list,
  createCustomer: customersService.create,
  updateCustomer: customersService.update,
  removeCustomer: customersService.remove,
  getSettings: settingsService.get,
  updateSettings: settingsService.update,
}
