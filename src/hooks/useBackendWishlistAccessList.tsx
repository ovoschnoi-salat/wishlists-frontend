import {useState, useEffect, useCallback} from 'react';
import {getApiUserWishlistAccess, ServiceWishlistAccessList} from '@/backend-client';
import {loadResult} from "@/hooks/loaderProps.ts";
import {toast} from "react-hot-toast";
import {ToastBackendError} from "@/components/ToastBackendError/ToastBackendError.tsx";

export const useBackendWishlistAccessList = (wishlistId: number): loadResult & { accessList?: ServiceWishlistAccessList } => {
  const [data, setData] = useState<ServiceWishlistAccessList>();
  const [isLoading, setIsLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setIsLoading(true);

      const {data, error} = await getApiUserWishlistAccess({
        query: {
          wishlist_id: wishlistId
        }
      });

      if (error) {
        setData(undefined);
        toast.error(<ToastBackendError error={error}/>)
        return
      }
      setData(data);
    } finally {
      setIsLoading(false);
    }
  }, [wishlistId]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return {
    accessList: data,
    isLoading: isLoading,
    refetch: fetch,
  };
};
