import {useRouter} from "next/router";
import Link from "next/link";
import coffeeStoreData from "../../data/coffee-stores.json";
import Head from "next/head";
import styles from "../../styles/coffee-store.module.css";
import Image from "next/image";
import cls from "classnames";
import { fetchCoffeeStores } from "../../lib/coffee-stores";
import { useContext, useEffect, useState } from "react";
import { StoreContext } from "../../store/store-context";
import useSWR from "swr";
import { isEmpty, fetcher } from "../../utils/";


//Aqui pegamos o id de cada coffe store e atribuímos eles ao id da página dinâmica;
export async function getStaticProps(staticProps){
  const params = staticProps.params;
  const coffeeStores = await fetchCoffeeStores();
  const findCoffeeStoreId = coffeeStores.find(coffeeStore => {
    return coffeeStore.id.toString() === params.id;
  })
  return {
    props: {
      coffeeStore: findCoffeeStoreId ? findCoffeeStoreId : {}
    }
  }
}

//Aqui informamos quais rotas precisam ser pré-renderizadas no lado do Servidor;
export async function getStaticPaths() {

  const coffeeStores = await fetchCoffeeStores();

  //Variável que recebe o ID de cada cafeteria no DB e atribui ele ao PATHS para não ser necessário digitar os parametros de cada path individualmente;
  const paths = coffeeStores.map((coffeeStore) => {
    return {
      params: {
        id: coffeeStore.id.toString(),
      },
    };
  });
  return {
    //Se FALLBACK for FALSE apenas as rotas especificadas no PATHS serão renderizadas e o restante retornará 404 not found;
    paths,
    fallback: true,
  };
}

//Para que estapágina e rota sejam devidamente criadas é precisa que tenha a síntaxe de um COMPONENTE REACT e que seja exportada por default;
const CoffeeStore = (initialProps) => {

  //O Router capta informações da rota em um objeto/ Aqui será usado para capturar o id da página dinâmica // Só funciona no lado do Client;
  const router = useRouter();

  //Estabelece uma mensagem caso a página seja criada em FALLBACK TRUE...
  if(router.isFallback){
    return <div>Loading...</div>;
  }

  const id = router.query.id;

  const [coffeeStore, setCoffeeStore] = useState(initialProps.coffeeStore)

  const {
    state: {
      coffeeStores
    }
  } = useContext(StoreContext);

  const handleCreateCoffeeStore = async (coffeeStore) => {
    try {

      const {name, voting, imgUrl, locality, address, id} = coffeeStore;

      const response = await fetch("/api/createCoffeeStore", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name, 
          voting: 0, 
          imgUrl, 
          locality: locality || "", 
          address: address || "", 
          id
        })
      });

      const dbCoffeeStore = response.json();
    } catch (err) {
      console.log("Error creating coffee store", err)
    }
  }

  useEffect(() => {
    async function handleCoffeeStoreFlow() {
      let store = initialProps.coffeeStore;

      if (isEmpty(store) && coffeeStores.length > 0) {
        store = coffeeStores.find(
          (coffeeStore) => coffeeStore.id.toString() === id
        );
      }

      if (!store) return;

      setCoffeeStore(store);

      try {
        // tenta buscar no banco primeiro
        const response = await fetch(`/api/getCoffeeStoreById?id=${id}`);
        const dbStore = await response.json();

        if (dbStore?.length > 0) {
          setVotingCount(dbStore[0].voting);
          setCoffeeStore(dbStore[0]);
        } else {
          // só cria se não existir
          await handleCreateCoffeeStore(store);
        }
      } catch (err) {
        console.log("Erro ao buscar/criar cafeteria:", err);
        setHasError(true);
      }
    }

    handleCoffeeStoreFlow();
  }, [id, initialProps.coffeeStore, coffeeStores]);

  //Variáveis em formato destructuring, precisam ser declaradas após a checagem de FALLBACK pois antes disso a página pode ainda não ter sido gerada;
  const {name,address,locality, imgUrl} = coffeeStore;
  const [votingCount, setVotingCount] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isReturningHome, setIsReturningHome] = useState(false);

  const handleBackHome = async () => {
    if (isReturningHome) return;

    try {
      setIsReturningHome(true);

      await router.push("/");
    } catch (error) {
      console.log("Erro ao voltar para home:", error);
      setIsReturningHome(false);
    }
  };

  const handleUpvoteButton = async () => {
    if (isVoting) return;

    try {
      setIsVoting(true);

      const response = await fetch("/api/favouriteCoffeeStoreById", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
        }),
      });

      const dbCoffeeStore = await response.json();

      if (dbCoffeeStore && dbCoffeeStore.length > 0) {
        setVotingCount((prev) => prev + 1);
      }
    } catch (err) {
      console.log("Error upvoting the coffee store", err);
    } finally {
      setIsVoting(false);
    }
  };

  if (hasError) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-lg">
          <h2 className="mb-3 text-2xl font-bold text-red-600">
            ☕ Ops! Algo deu errado
          </h2>

          <p className="mb-6 text-gray-600 leading-relaxed">
            Não foi possível carregar os detalhes desta cafeteria no momento.
            Tente novamente em alguns instantes.
          </p>

          <Link href="/" className="inline-block rounded-lg bg-amber-600 px-5 py-2 text-white hover:bg-amber-700 transition">
            Voltar para a página inicial
          </Link>
        </div>
      </div>
    );
  }

  //O que há dentro das chaves é uma concatenação do texto simples com i id gerado dinamicamente na URL desta página;
  //O LEGACY BEHAVIOR permite que o elemento html Anchor possa ser usado na versão 13 do Next;
  return( 
    <div className={styles.layout}>
      <Head>
        <title>{name}</title>
      </Head>
      <div className={styles.container}>
        <div className={styles.col1}>
        <div className={styles.backToHomeLink}>
          <button
            onClick={handleBackHome}
            disabled={isReturningHome}
            className={styles.backButton}
          >
            {isReturningHome ? (
              <>
                <span className={styles.spinner}></span>
                Voltando...
              </>
            ) : (
              <>← Voltar ao início</>
            )}
          </button>
        </div>
          <div className={styles.nameWrapper}>
            <h1 className={styles.name}>{name}</h1>
          </div>
          <Image 
            src={imgUrl || "https://images.unsplash.com/photo-1504753793650-d4a2b783c15e?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=2000&q=80"} 
            width={600} 
            height={360} 
            className={styles.storeImg} 
            alt={name}>
          </Image>
        </div>

        <div className={cls("glass",styles.col2)}>

          {address && (
            <div className={styles.iconWrapper}>
              <Image src="/static/icons/places.svg" width={24} height="24"/>
              <p className={styles.text}>{address}</p>
            </div>
          )}

          {locality && (
            <div className={styles.iconWrapper}>
              <Image src="/static/icons/nearMe.svg" width={24} height="24"/>
              <p className={styles.text}>{locality}</p>
            </div>
          )}
          
          <div className={styles.iconWrapper}>
            <Image src="/static/icons/star.svg" width={24} height="24"/>
            <p className={styles.text}>{votingCount}</p>
          </div>
          <button
            className={`
              ${styles.upvoteButton}
              flex items-center justify-center gap-2
              transition-all duration-300
              active:scale-95
              disabled:opacity-70
              disabled:cursor-not-allowed
            `}
            onClick={handleUpvoteButton}
            disabled={isVoting}
          >
            {isVoting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                Votando...
              </>
            ) : (
              <>
                ⭐ Votar!
              </>
            )}
          </button>
        </div>
      </div>  
    </div>
  );
}

export default CoffeeStore;