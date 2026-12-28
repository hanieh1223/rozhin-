<?php
declare(strict_types=1);

/**
 * Educational pricing policy for the university demo.
 *
 * metal = weight × 18k rate × (karat / 18)
 * labor = fixed labor amount saved on the product
 * profit = (metal + labor) × profit percentage
 * tax = (labor + profit) × tax percentage
 * final = rounded(metal + labor + profit + tax)
 *
 * This is a configurable demonstration policy, not a claim about a
 * particular jeweller's commercial or statutory tax rules.
 */
function getStoreSettings(PDO $db): array
{
    $rows = $db->query('SELECT setting_key, setting_value FROM store_settings')->fetchAll();
    $settings = [];
    foreach ($rows as $row) {
        $settings[(string) $row['setting_key']] = (string) $row['setting_value'];
    }
    return $settings;
}

function calculateProductPrice(PDO $db, array $product, ?array $settings = null): array
{
    $settings = $settings ?? getStoreSettings($db);
    $weight = isset($product['weight_gram']) && $product['weight_gram'] !== ''
        ? (float) $product['weight_gram'] : 0.0;
    $karat = isset($product['karat']) && $product['karat'] !== ''
        ? (float) $product['karat'] : 0.0;

    if ($weight <= 0 || $karat <= 0) {
        $manualPrice = (int) ($product['price_irr'] ?? 0);
        return [
            'mode' => 'manual',
            'metal_value_irr' => 0,
            'labor_fee_irr' => (int) ($product['labor_fee_irr'] ?? 0),
            'profit_irr' => 0,
            'tax_irr' => 0,
            'price_irr' => $manualPrice,
            'formula_version' => 'manual-v1',
        ];
    }

    if ($karat > 24) {
        throw new DomainException('عیار محصول نمی‌تواند بیشتر از ۲۴ باشد.');
    }

    $rateValue = ($product['gold_rate_irr_per_gram'] ?? null) ?: ($settings['gold_rate_18k_irr_per_gram'] ?? 0);
    $laborValue = $product['labor_fee_irr'] ?? 0;
    $profitPercent = isset($product['profit_percent']) && $product['profit_percent'] !== null && $product['profit_percent'] !== ''
        ? (float) $product['profit_percent']
        : (float) ($settings['default_profit_percent'] ?? 7);
    $taxPercent = isset($product['tax_percent']) && $product['tax_percent'] !== null && $product['tax_percent'] !== ''
        ? (float) $product['tax_percent']
        : (float) ($settings['default_tax_percent'] ?? 10);
    $roundingValue = $settings['price_rounding_irr'] ?? 1000;

    if (!is_numeric($rateValue) || !is_finite((float) $rateValue) ||
        (float) $rateValue < 1 || (float) $rateValue > PHP_INT_MAX ||
        !is_numeric($laborValue) || !is_finite((float) $laborValue) ||
        (float) $laborValue < 0 || (float) $laborValue > PHP_INT_MAX ||
        !is_finite($weight) || !is_finite($karat) ||
        !is_finite($profitPercent) || !is_finite($taxPercent) ||
        $profitPercent < 0 || $profitPercent > 100 ||
        $taxPercent < 0 || $taxPercent > 100 ||
        !is_numeric($roundingValue) || !is_finite((float) $roundingValue) ||
        (float) $roundingValue < 1 || (float) $roundingValue > PHP_INT_MAX) {
        throw new DomainException('نرخ، اجرت، وزن، عیار یا درصدهای قیمت‌گذاری خارج از محدوده مجاز است.');
    }

    $rate = (int) $rateValue;
    $labor = (int) $laborValue;
    $rounding = (int) $roundingValue;
    $metalValue = $weight * $rate * ($karat / 18);
    if (!is_finite($metalValue) || $metalValue < 1 || $metalValue > PHP_INT_MAX) {
        throw new DomainException('ارزش فلز محاسبه‌شده خارج از محدوده مجاز است.');
    }
    $metal = (int) round($metalValue);

    $profitValue = ($metal + $labor) * $profitPercent / 100;
    if (!is_finite($profitValue) || $profitValue < 0 || $profitValue > PHP_INT_MAX) {
        throw new DomainException('سود محاسبه‌شده خارج از محدوده مجاز است.');
    }
    $profit = (int) round($profitValue);

    $taxValue = ($labor + $profit) * $taxPercent / 100;
    if (!is_finite($taxValue) || $taxValue < 0 || $taxValue > PHP_INT_MAX) {
        throw new DomainException('مالیات نمایشی محاسبه‌شده خارج از محدوده مجاز است.');
    }
    $tax = (int) round($taxValue);

    $rawTotal = (float) $metal + (float) $labor + (float) $profit + (float) $tax;
    if (!is_finite($rawTotal) || $rawTotal < 1 || $rawTotal > PHP_INT_MAX) {
        throw new DomainException('مبلغ نهایی محصول معتبر یا قابل ذخیره نیست.');
    }
    $roundedTotal = round($rawTotal / $rounding) * $rounding;
    if (!is_finite($roundedTotal) || $roundedTotal < 1 || $roundedTotal > PHP_INT_MAX) {
        throw new DomainException('مبلغ نهایی پس از گرد کردن خارج از محدوده مجاز است.');
    }
    $final = (int) $roundedTotal;

    if ($metal < 1 || $final < 1) {
        throw new DomainException('مبلغ محاسبه‌شده محصول معتبر نیست.');
    }

    return [
        'mode' => 'formula',
        'metal_value_irr' => $metal,
        'labor_fee_irr' => $labor,
        'profit_irr' => $profit,
        'tax_irr' => $tax,
        'price_irr' => $final,
        'gold_rate_irr_per_gram' => $rate,
        'profit_percent' => $profitPercent,
        'tax_percent' => $taxPercent,
        'rounding_irr' => $rounding,
        'formula_version' => (string) ($settings['pricing_formula_version'] ?? 'educational-v1'),
    ];
}
