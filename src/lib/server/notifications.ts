import type { Prisma, StockLocationType } from "@prisma/client";

export interface SyncNotificationParams {
  productId: string;
  locationType: StockLocationType;
  branchId: string | null;
  currentStock: number;
  minStock: number;
}

export async function syncStockNotification(
  tx: Prisma.TransactionClient,
  params: SyncNotificationParams
): Promise<void> {
  const { productId, locationType, branchId, currentStock, minStock } = params;

  const activeAlert = await tx.stockNotification.findFirst({
    where: {
      productId,
      locationType,
      branchId: branchId ?? null,
      status: "PERLU_RESTOK",
    },
  });

  if (currentStock <= minStock) {
    if (activeAlert) {
      await tx.stockNotification.update({
        where: { id: activeAlert.id },
        data: {
          currentStockSnapshot: currentStock,
          minStockThreshold: minStock,
        },
      });
    } else {
      await tx.stockNotification.create({
        data: {
          productId,
          locationType,
          branchId: branchId ?? null,
          minStockThreshold: minStock,
          currentStockSnapshot: currentStock,
          status: "PERLU_RESTOK",
          isRead: false,
        },
      });
    }
  } else if (activeAlert) {
    await tx.stockNotification.updateMany({
      where: {
        productId,
        locationType,
        branchId: branchId ?? null,
        status: "PERLU_RESTOK",
      },
      data: {
        status: "SELESAI",
        currentStockSnapshot: currentStock,
        resolvedAt: new Date(),
      },
    });
  }
}
