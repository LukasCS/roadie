// Invented data for the static page: invented bands and venues in real cities. No real people or businesses.
export default {
    venues: [
        { Id: "v01", Name: "Sala Faro", City__c: "Valparaiso", Country__c: "Chile", Capacity__c: 800 },
        { Id: "v02", Name: "Galpon Lumbre", City__c: "Santiago", Country__c: "Chile", Capacity__c: 1200 },
        { Id: "v03", Name: "Casa Niebla", City__c: "Concepcion", Country__c: "Chile", Capacity__c: 500 },
        { Id: "v04", Name: "Bodega Sonora", City__c: "Mendoza", Country__c: "Argentina", Capacity__c: 2000 },
        { Id: "v05", Name: "Club Marea", City__c: "La Serena", Country__c: "Chile", Capacity__c: 600 },
        { Id: "v06", Name: "Hangar Cobre", City__c: "Antofagasta", Country__c: "Chile", Capacity__c: 900 },
        { Id: "v07", Name: "Patio Ceibo", City__c: "Montevideo", Country__c: "Uruguay", Capacity__c: 1000 },
        { Id: "v08", Name: "Sala Austral", City__c: "Puerto Montt", Country__c: "Chile", Capacity__c: 450 }
    ],
    tours: [
        {
            Id: "a01",
            Name: "Salt and Static Tour",
            Band__c: "The Paper Lanterns",
            Status__c: "Confirmed",
            Start_Date__c: "2027-03-01",
            End_Date__c: "2027-03-10",
            Budget__c: 20000
        },
        {
            Id: "a02",
            Name: "Winter Coast Run",
            Band__c: "Cobalt Orchard",
            Status__c: "On Tour",
            Start_Date__c: "2027-01-10",
            End_Date__c: "2027-01-16",
            Budget__c: 9000
        },
        {
            Id: "a03",
            Name: "First Light Shows",
            Band__c: "Moth Meridian",
            Status__c: "Planning",
            Start_Date__c: "2027-05-02",
            End_Date__c: "2027-05-08",
            Budget__c: 5000
        }
    ],
    shows: [
        {
            id: "s01",
            tourId: "a01",
            venueId: "v01",
            showDate: "2027-03-01",
            status: "Confirmed",
            guarantee: 12000,
            ticketPrice: 25,
            ticketsSold: 640,
            doorSplit: 85
        },
        {
            id: "s02",
            tourId: "a01",
            venueId: "v02",
            showDate: "2027-03-02",
            status: "Played",
            guarantee: 15000,
            ticketPrice: 30,
            ticketsSold: 1100,
            doorSplit: 80
        },
        {
            id: "s03",
            tourId: "a01",
            venueId: "v03",
            showDate: "2027-03-03",
            status: "Confirmed",
            guarantee: 5000,
            ticketPrice: 20,
            ticketsSold: 150,
            doorSplit: 85
        },
        {
            id: "s04",
            tourId: "a01",
            venueId: "v05",
            showDate: "2027-03-05",
            status: "Confirmed",
            guarantee: 4000,
            ticketPrice: 22.5,
            ticketsSold: 333,
            doorSplit: 82.5
        },
        {
            id: "s05",
            tourId: "a01",
            venueId: "v06",
            showDate: "2027-03-07",
            status: "Cancelled",
            guarantee: 9000,
            ticketPrice: 28,
            ticketsSold: 700,
            doorSplit: 85
        },
        {
            id: "s06",
            tourId: "a01",
            venueId: "v07",
            showDate: "2027-03-09",
            status: "Confirmed",
            guarantee: 9000,
            ticketPrice: 18.75,
            ticketsSold: 999,
            doorSplit: 90
        },
        {
            id: "s07",
            tourId: "a02",
            venueId: "v07",
            showDate: "2027-01-10",
            status: "Played",
            guarantee: 6000,
            ticketPrice: 20,
            ticketsSold: 820,
            doorSplit: 85
        },
        {
            id: "s08",
            tourId: "a02",
            venueId: "v04",
            showDate: "2027-01-12",
            status: "Played",
            guarantee: 7000,
            ticketPrice: 18,
            ticketsSold: 1300,
            doorSplit: 80
        },
        {
            id: "s09",
            tourId: "a02",
            venueId: "v02",
            showDate: "2027-01-13",
            status: "Confirmed",
            guarantee: 8000,
            ticketPrice: 24,
            ticketsSold: 900,
            doorSplit: 85
        },
        {
            id: "s10",
            tourId: "a03",
            venueId: "v08",
            showDate: "2027-05-03",
            status: "Hold",
            guarantee: 1500,
            ticketPrice: 15,
            ticketsSold: 0,
            doorSplit: 80
        }
    ],
    expenses: [
        { tourId: "a01", category: "Travel", amount: 4200 },
        { tourId: "a01", category: "Lodging", amount: 3150.5 },
        { tourId: "a01", category: "Crew", amount: 6000 },
        { tourId: "a01", category: "Production", amount: 1800 },
        { tourId: "a02", category: "Travel", amount: 3000 },
        { tourId: "a02", category: "Lodging", amount: 2500 },
        { tourId: "a02", category: "Crew", amount: 4100 }
    ]
};
