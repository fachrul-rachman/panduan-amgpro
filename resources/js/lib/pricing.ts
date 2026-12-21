import type { Catalog, CatalogItem, Service } from '../types/pricing';

export const rupiah = (value: number | bigint) =>
    'Rp ' + value.toLocaleString('id-ID');

export type Payment = 'cash' | 'early' | 'installment';

export function calculateEstimate(
    item: CatalogItem,
    quantity: number,
    payment: Payment,
    areaSelected: boolean,
    recipients: number,
    funeral?: Service,
    other?: Service,
) {
    const unitCount = BigInt(quantity);
    const people = BigInt(recipients);
    const installment = payment === 'installment' && !item.product.cash_only;
    const early = payment === 'early' && !item.product.cash_only;
    const base =
        BigInt(
            (installment
                ? item.installment_normal_price
                : item.cash_normal_price) ?? 0,
        ) * unitCount;
    const price =
        BigInt(
            (installment
                ? item.installment_promo_price
                : early
                  ? item.cash_early_price
                  : item.cash_promo_price) ?? 0,
        ) * unitCount;
    const fee = BigInt(item.booking_fee ?? 0) * unitCount;
    const area = areaSelected
        ? BigInt(item.area_service_price ?? 0) * unitCount
        : 0n;
    const funeralCost = BigInt(funeral?.price ?? 0) * people;
    const otherCost = BigInt(other?.price ?? 0) * people;
    const scheme = installment
        ? 'Cicilan 12 bulan'
        : item.product.cash_only
          ? 'Tunai paket'
          : early
            ? 'Tunai • 7 hari'
            : 'Tunai • 14 hari';
    const details: { label: string; amount: bigint; discount?: boolean }[] = [
        { label: 'Harga normal', amount: base },
        { label: 'Potongan harga', amount: base - price, discount: true },
        { label: 'Harga promo', amount: price },
        { label: 'Booking fee', amount: fee },
    ];
    if (installment) {
        const dp = BigInt(item.down_payment ?? 0) * unitCount;
        details.push(
            { label: 'DP 20% termasuk booking fee', amount: dp },
            { label: 'Sisa DP', amount: dp - fee },
            {
                label: 'Angsuran per bulan × 12',
                amount: BigInt(item.monthly_installment ?? 0) * unitCount,
            },
        );
    } else {
        details.push({ label: 'Sisa pelunasan kavling', amount: price - fee });
    }
    // Only the plot price can be paid in installments. Area costs and services are always paid separately.
    const extraRows: { label: string; amount: bigint }[] = [];
    if (area > 0n)
        extraRows.push({
            label: item.product.area_service_type ?? 'Biaya area',
            amount: area,
        });
    if (funeral)
        extraRows.push({
            label: funeral.name + ' × ' + recipients,
            amount: funeralCost,
        });
    if (other)
        extraRows.push({
            label: other.name + ' × ' + recipients,
            amount: otherCost,
        });

    return {
        scheme,
        details,
        extraRows,
        separate: installment,
        plotTotal: price,
        total: price + area + funeralCost + otherCost,
        extras: area + funeralCost + otherCost,
    };
}

export function estimateText(
    item: CatalogItem,
    quantity: number,
    period: NonNullable<Catalog['period']>,
    estimate: ReturnType<typeof calculateEstimate>,
    formatted: boolean,
) {
    const bold = (text: string) => (formatted ? `*${text}*` : text);
    const strike = (text: string) => (formatted ? `~${text}~` : text);
    const lines = [
        'Al Azhar Memorial Garden',
        period.name,
        ...(period.expired
            ? [
                  'PERHATIAN: Periode promo sudah berakhir. Harga merupakan referensi terakhir.',
              ]
            : []),
        '',
        bold('Detail Harga Kavling'),
        `${item.product.name} × ${quantity}`,
        estimate.scheme,
        ...estimate.details.map((row, index) => {
            const text = `${row.label}: ${rupiah(row.amount)}`;
            return index === 0 ? strike(text) : index === 2 ? bold(text) : text;
        }),
        ...(estimate.extraRows.length
            ? [
                  '',
                  ...(estimate.separate
                      ? [
                            bold(
                                'Dibayar dengan cicilan: ' +
                                    rupiah(estimate.plotTotal),
                            ),
                            '',
                            bold('Dibayar terpisah (tidak dapat dicicil)'),
                        ]
                      : [bold('Layanan tambahan')]),
                  ...estimate.extraRows.map(
                      (row) => `${row.label}: ${rupiah(row.amount)}`,
                  ),
              ]
            : []),
        '',
        bold('Total estimasi: ' + rupiah(estimate.total)),
        'Harga kavling termasuk PPN 11%, perawatan rumput selamanya, parkir, tenda dan kursi saat ziarah serta penggunaan fasilitas konsumen Al Azhar Memorial Garden.',
    ];
    return lines.join('\n');
}
