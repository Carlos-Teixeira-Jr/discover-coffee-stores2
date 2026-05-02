import { createApi } from 'unsplash-js';

// API do Unsplash
const unsplashApi = createApi({
  accessKey: process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY,
});

const getListOfCoffeeStorePhotos = async () => {
  const photos = await unsplashApi.search.getPhotos({
    query: 'coffee shop',
    perPage: 30,
  });

  const unsplashResults = photos.response?.results || [];

  return unsplashResults.map((result) => result.urls.small);
};

const getOverpassQuery = (lat, lng) => {
  return `
    [out:json][timeout:25];
    (
      node["amenity"="cafe"](around:1500,${lat},${lng});
    );
    out body;
  `;
};

export const fetchCoffeeStores = async (
  latLong = "-32.03344935963646,-52.09834152226488",
  limit = 6
) => {
  const [lat, lng] = latLong.split(',');

  const photos = await getListOfCoffeeStorePhotos();

  const query = getOverpassQuery(lat, lng, limit);

  const response = await fetch(
    "https://overpass.kumi.systems/api/interpreter",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
        "User-Agent": "CoffeeConnoisseur/1.0 teixeirahist1988@gmail.com",
        "Referer": "http://localhost:3000"
      },
      body: `data=${encodeURIComponent(query)}`
    }
  );

  const rawText = await response.text();

  if (!response.ok) {
    console.log("Overpass error:", rawText);
    throw new Error("Failed to fetch coffee stores");
  }

  const data = JSON.parse(rawText);

  const formattedData = data?.elements
    ?.slice(0, limit)
    .map((result, idx) => ({
      id: result.id,
      name: result.tags?.name || "Coffee Shop",
      address: result.tags?.["addr:street"] || "",
      locality: result.tags?.["addr:city"] || "",
      imgUrl: photos[idx] || null,
      lat: result.lat || result.center?.lat,
      lng: result.lon || result.center?.lon,
    }));

  console.log(formattedData);

  return formattedData;
};