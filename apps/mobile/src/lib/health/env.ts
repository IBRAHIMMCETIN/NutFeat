import Constants, { ExecutionEnvironment } from "expo-constants";

/** Expo Go'da (mağaza istemcisi) özel yerel modüller bulunmaz. */
export const isExpoGo = (): boolean => Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
