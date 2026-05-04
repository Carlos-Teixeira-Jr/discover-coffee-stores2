import { getMinifiedRecords, table, findRecordByFilter } from "../../lib/airtable";

const getCoffeeStoreById = async (req,res) => {
  const {id} = req.query;


  try{
    if(id){

      const records = await findRecordByFilter(id);

      if(records.length !== 0){
        res.json(records)
      }else{
        if(records.length !== 0){
          res.json(records)
        }else{
          res.json([])
        }
      }

    }else{
      res.status(400);
      res.json({message: "Id is missing"})
    }
    
  }catch(error){
    res.status(500);
    res.json({message: "Someting went wrong", error})
  }

}

export default getCoffeeStoreById;