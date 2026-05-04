import { createApi } from 'unsplash-js';

//Constante que armazena a chave daAPI do Unsplash;
const unsplashApi = createApi({
  accessKey: process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY,
});

const getUrlForCoffeeStores = (latLong, limit) => {
  const [lat, lng] = latLong.split(",");

  return `https://api.geoapify.com/v2/places?categories=catering.cafe&filter=circle:${lng},${lat},5000&bias=proximity:${lng},${lat}&limit=${limit}&apiKey=${process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY}`;
};

const getListOfCoffeeStorePhotos = async () => {
  //Faz uma requisição de busca na APIdo UNSPLASH para buscar fotos de cafeterias randômicas para preencher os cards;
  const photos = await unsplashApi.search.getPhotos({
    query: 'coffee shop',
    perPage: 30,
  });
  const unsplashResults = photos.response?.results || [];
  return unsplashResults.map((result) => result.urls["small"]);
}

export const fetchCoffeeStores = async (latLong = "-32.03344935963646,-52.09834152226488", limit = 6) => {

  const photos = await getListOfCoffeeStorePhotos();

  //Requisição das coffee shops para a API do Foursquare;
  const response = await fetch(
    getUrlForCoffeeStores(latLong, limit)
  );

  const data = await response.json();

  return data.features.map((result, idx) => {
    const props = result.properties;
    return {
      id: props.place_id,
      address: props.formatted ?? "",
      name: props.name ? props.name : props.street ? props.street : "Cafeteria",
      locality: props.city ?? "",
      imgUrl: photos.length > 0 ? photos[idx] : null,
    };
  });
};