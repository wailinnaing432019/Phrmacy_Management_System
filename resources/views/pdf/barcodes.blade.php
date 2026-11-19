<!DOCTYPE html>
<html>

<head>
    <title>Barcodes - {{ $medicinesData['name'] }}</title>
    <style>
        @page {
            margin: 8mm 0mm;
        }

        html, body {
            margin: 0;
            padding: 0;
            font-family: DejaVu Sans, sans-serif;
            background: #ffffff;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin: 0;
            padding: 0;
        }

        td {
            width: 20%;
            /* 5 items per row */
            text-align: center;
            padding: 6px 2px;
            vertical-align: top;
            box-sizing: border-box;
        }

        .barcode {
            page-break-inside: avoid;
            text-align: center;
            padding: 3px 1px;
        }

        .med-name {
            font-size: 8px;
            font-weight: bold;
            color: #111111;
            margin-bottom: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 100%;
        }

        .barcode img {
            max-width: 96%;
            height: 32px;
            display: block;
            margin: 0 auto;
        }

        .code {
            display: block;
            font-size: 8px;
            font-family: monospace;
            font-weight: bold;
            color: #222222;
            margin-top: 2px;
            letter-spacing: 0.5px;
        }
    </style>
</head>

<body>
    <table>
        <tr>
            @for ($i = 0; $i < $medicinesData['qty']; $i++)
                <td>
                    <div class="barcode">
                        <div class="med-name">{{ $medicinesData['name'] }}</div>
                        <img src="{{ $medicinesData['barcode_src'] }}" alt="{{ $medicinesData['name'] }}">
                        <span class="code">{{ $medicinesData['barcode'] }}</span>
                    </div>
                </td>
                @if (($i + 1) % 5 == 0 && ($i + 1) < $medicinesData['qty'])
        </tr>
        <tr>
                @endif
            @endfor
            @php
                $remaining = (5 - ($medicinesData['qty'] % 5)) % 5;
            @endphp
            @for ($j = 0; $j < $remaining; $j++)
                <td></td>
            @endfor
        </tr>
    </table>
</body>

</html>
