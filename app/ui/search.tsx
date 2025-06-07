'use client';

import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';

export default function Search({ placeholder }: { placeholder: string }) {
  //recuperer les parametres de l'url actuel (query, srting), ex: ?query=reac
  const searchParams = useSearchParams();
  //Récupère le chemin actuel de l'URL, ex:/dahboard/invoice
  const pathname = usePathname();
  //utiliser la methode ~replace~de router pour mettre a jour l'url sans recharger la page
  const { replace } = useRouter();

  const handleSearch = useDebouncedCallback((term: string) => {
    console.log(`Searching... ${term}`);
    // creer un nouvel objet URLSearchParams base sur les parametres actuels de l'URL
    const params = new URLSearchParams(searchParams);
    params.set('page', '1');
    if (term) {
      // Ajoute ou met à jour le paramètre 'query' avec la valeur saisie dans l'input
      params.set('query', term);
    } else {
      //si l'input est vide supprimer le parametre'query' de l'URL
      params.delete('query');
    }
    // Met à jour l'URL avec les nouveaux paramètres sans recharger la page
    replace(`${pathname}?${params.toString()}`);
  }, 300)

  return (
    <div className="relative flex flex-1 flex-shrink-0">
      <label htmlFor="search" className="sr-only">
        Search
      </label>
      <input
        className="peer block w-full rounded-md border border-gray-200 py-[9px] pl-10 text-sm outline-2 placeholder:text-gray-500"
        placeholder={placeholder}
        onChange={(e) => { handleSearch(e.target.value); }}
        defaultValue={searchParams.get('query')?.toString()}
      />
      <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
    </div>
  );
}
