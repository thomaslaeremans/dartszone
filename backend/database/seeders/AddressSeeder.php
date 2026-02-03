<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Address;

class AddressSeeder extends Seeder
{
    public function run(): void
    {
        $addresses = [
            [
                'street' => 'Stationsstraat',
                'house_number' => '12',
                'postal_code' => '2230',
                'city' => 'Herselt',
                'country' => 'Belgium',
            ],
            [
                'street' => 'Nieuwstraat',
                'house_number' => '45B',
                'postal_code' => '3200',
                'city' => 'Aarschot',
                'country' => 'Belgium',
            ],
            [
                'street' => 'Kerkplein',
                'house_number' => '1',
                'postal_code' => '2440',
                'city' => 'Geel',
                'country' => 'Belgium',
            ],
            [
                'street' => 'Mechelsesteenweg',
                'house_number' => '210',
                'postal_code' => '2800',
                'city' => 'Mechelen',
                'country' => 'Belgium',
            ],
            [
                'street' => 'Grote Markt',
                'house_number' => '7',
                'postal_code' => '2000',
                'city' => 'Antwerp',
                'country' => 'Belgium',
            ],
        ];

        foreach ($addresses as $address) {
            Address::create($address);
        }
    }
}
